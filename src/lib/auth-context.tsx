"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ApiError, guardarToken, leerToken, pedir } from "@/lib/api";

// El usuario del front ya NO trae contraseña: el back nunca la devuelve
// (en la entidad es select:false) y no tiene sentido guardarla en el navegador.
// El id lo dejamos como string porque el resto del front (apartamentos,
// opiniones, foro) compara ids como texto.
export type Usuario = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "usuario";
  university?: string;
  bio?: string;
};

// Así lo manda el back: id numérico y null en lo opcional
type UsuarioApi = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "usuario";
  university?: string | null;
  bio?: string | null;
};

type RespuestaAuth = { accessToken: string; user: UsuarioApi };

type AuthError =
  | "emailTaken"
  | "invalidCredentials"
  | "wrongPassword"
  | "tooMany"
  | "generic"
  | null;

type Resultado = { ok: true } | { ok: false; error: AuthError };

type AuthContextValue = {
  user: Usuario | null;
  loading: boolean;
  register: (data: {
    name: string;
    email: string;
    password: string;
  }) => Promise<Resultado>;
  login: (email: string, password: string) => Promise<Resultado>;
  logout: () => void;
  updateProfile: (changes: {
    name: string;
    email: string;
    university?: string;
    bio?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<Resultado>;
  deleteAccount: (currentPassword: string) => Promise<Resultado>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Pasamos del formato del back al del front (id a texto, null a undefined)
function aUsuario(u: UsuarioApi): Usuario {
  return {
    id: String(u.id),
    name: u.name,
    email: u.email,
    role: u.role,
    university: u.university ?? undefined,
    bio: u.bio ?? undefined,
  };
}

// Cada pantalla pasa qué significa cada código en su caso: un 401 en login
// es "credenciales malas", pero un 403 al borrar cuenta es "clave actual mala".
function aError(e: unknown, significados: Record<number, AuthError>): AuthError {
  if (e instanceof ApiError) {
    if (e.status === 429) return "tooMany"; // el login del back tiene throttle
    return significados[e.status] ?? "generic";
  }
  return "generic"; // fetch falló: back apagado o sin red
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);

  // Al cargar la app: si hay token guardado le preguntamos al back quién es.
  // Si el token venció o es inválido el back responde 401 y lo botamos.
  // Va dentro de una promesa (no sincrónico en el efecto) para que el HTML
  // del servidor y el del cliente coincidan al hidratar, como ya estaba.
  useEffect(() => {
    let activo = true;
    (async () => {
      if (leerToken()) {
        try {
          const actual = await pedir<UsuarioApi>("/users/me");
          if (activo) setUser(aUsuario(actual));
        } catch (e) {
          // 401 = token malo, se borra. Si fue otro error (back apagado)
          // dejamos el token por si el back vuelve.
          if (e instanceof ApiError && e.status === 401) guardarToken(null);
        }
      }
      if (activo) setLoading(false);
    })();
    return () => {
      activo = false;
    };
  }, []);

  // register y login hacen lo mismo al final: guardar token y usuario
  const iniciarSesion = useCallback((respuesta: RespuestaAuth) => {
    guardarToken(respuesta.accessToken);
    setUser(aUsuario(respuesta.user));
  }, []);


const login = useCallback<AuthContextValue["login"]>(
    async (email, password) => {
      try {
        const respuesta = await pedir<RespuestaAuth>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        iniciarSesion(respuesta);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: aError(e, { 401: "invalidCredentials" }) };
      }
    },
    [iniciarSesion],
  );

  const register = useCallback<AuthContextValue["register"]>(
    async (data) => {
      try {
        // El back solo crea la cuenta (201) el toek lo da auth
        await pedir<unknown>("/auth/register", {
          method: "POST",
          body: JSON.stringify(data),
        });
      } catch (e) {
        return { ok: false, error: aError(e, { 409: "emailTaken" }) };
      }

      // Cuenta creada: entramos de una con el mismo correo y clave para que
      // la persona no tenga que loguearse a mano después de registrarse.
      return login(data.email, data.password);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  

  // El JWT no se "cierra" en el back (es stateless): cerrar sesión es
  // botar el token aquí en el navegador.
  const logout = useCallback(() => {
    guardarToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback<AuthContextValue["updateProfile"]>(
    async (changes) => {
      try {
        const actualizado = await pedir<UsuarioApi>("/users/me", {
          method: "PATCH",
          body: JSON.stringify(changes),
        });
        setUser(aUsuario(actualizado));
        return { ok: true };
      } catch (e) {
        // 409 = correo de otro, 403 = la clave actual no coincide
        return {
          ok: false,
          error: aError(e, { 409: "emailTaken", 403: "wrongPassword" }),
        };
      }
    },
    [],
  );

  const deleteAccount = useCallback<AuthContextValue["deleteAccount"]>(
    async (currentPassword) => {
      try {
        await pedir<void>("/users/me", {
          method: "DELETE",
          body: JSON.stringify({ password: currentPassword }),
        });
        guardarToken(null);
        setUser(null);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: aError(e, { 403: "wrongPassword" }) };
      }
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, register, login, logout, updateProfile, deleteAccount }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}