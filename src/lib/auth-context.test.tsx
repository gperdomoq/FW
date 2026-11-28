import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { useAuth } from "./auth-context";
import { leerToken } from "./api";
import * as store from "./storage";

// Componente mínimo para ver qué sabe el AuthProvider
function Sesion() {
  const { user, loading, logout } = useAuth();
  if (loading) return <p>cargando</p>;
  return (
    <div>
      <p data-cy="estado">{user ? user.name : "sin sesion"}</p>
      <button onClick={logout}>salir</button>
    </div>
  );
}

describe("AuthProvider — sesión con token", () => {
  it("caso exitoso: con token válido restaura la sesión desde /users/me", async () => {
    const ana = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
    store.setSessionUserId(ana.id);

    render(<Sesion />);

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();
    expect(leerToken()).toBeTruthy();
  });

  it("caso que falla: token vencido o inválido (401) lo borra y queda sin sesión", async () => {
    // hay token (lo deja jest.setup) pero el back falso no tiene a nadie en sesión
    render(<Sesion />);

    expect(await screen.findByText("sin sesion")).toBeInTheDocument();
    expect(leerToken()).toBeNull();
  });

  it("caso exitoso: cerrar sesión borra el token y deja sin usuario", async () => {
    const ana = store.createUser({ name: "Ana Torres", email: "ana@example.com", password: "claveSegura123" });
    store.setSessionUserId(ana.id);
    const user = userEvent.setup();
    render(<Sesion />);
    await screen.findByText("Ana Torres");

    await user.click(screen.getByRole("button", { name: "salir" }));

    await waitFor(() => expect(screen.getByText("sin sesion")).toBeInTheDocument());
    expect(leerToken()).toBeNull();
  });
});