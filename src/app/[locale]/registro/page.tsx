"use client";

import { useReducer } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";

type State = {
  name: string;
  email: string;
  password: string;
  errors: Record<string, string>;
};

type Action =
  | { type: "SET_FIELD"; field: "name" | "email" | "password"; value: string }
  | { type: "SET_ERROR"; field: string; error: string }
  | { type: "RESET" };

const initialState: State = {
  name: "",
  email: "",
  password: "",
  errors: {},
};

function registroReducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_FIELD":
      return { ...state, [action.field]: action.value };
    case "SET_ERROR":
      return { ...state, errors: { ...state.errors, [action.field]: action.error } };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

function validate(field: string, value: string): string {
  switch (field) {
    case "name":
      return value.trim().length >= 2 ? "" : "minLength";
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "invalidEmail";
    case "password":
      return value.length >= 8 ? "" : "shortPassword";
    default:
      return "";
  }
}

export default function RegistroPage() {
  const t = useTranslations("Registro");
  const locale = useLocale();
  const router = useRouter();
  const { register } = useAuth();
  const [state, dispatch] = useReducer(registroReducer, initialState);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    dispatch({
      type: "SET_FIELD",
      field: name as "name" | "email" | "password",
      value,
    });
    if (state.errors[name]) {
      dispatch({ type: "SET_ERROR", field: name, error: validate(name, value) });
    }
  }

  function handleBlur(e: React.FocusEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    dispatch({ type: "SET_ERROR", field: name, error: validate(name, value) });
  }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    let hayErrores = false;
    for (const field of ["name", "email", "password"] as const) {
      const error = validate(field, state[field]);
      dispatch({ type: "SET_ERROR", field, error });
      if (error) hayErrores = true;
    }
    if (hayErrores) return;

    const result = await register({
      name: state.name.trim(),
      email: state.email.trim(),
      password: state.password,
    });
    if (!result.ok) {
      // 409 = el correo ya existe; cualquier otra cosa (back caído, etc.)
      // sale como error general en el campo de correo
      dispatch({
        type: "SET_ERROR",
        field: "email",
        error: result.error === "emailTaken" ? "emailTaken" : "generic",
      });
      return;
    }

    router.push(`/${locale}`);
  }

  function campo(name: "name" | "email" | "password", type: string) {
    const error = state.errors[name];
    return (
      <div className="mt-4">
        <label htmlFor={name} className="block font-semibold">
          {t(name)}
        </label>
        <input
          id={name}
          name={name}
          type={type}
          value={state[name]}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
          data-cy={`input-${name}`}
        />
        {error && (
          <p id={`${name}-error`} role="alert" className="mt-1 text-sm text-red-700" data-cy={`error-${name}`}>
            {t(`errors.${error}`)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex justify-center px-4 py-10">
      <form onSubmit={handleSubmit} noValidate className="tarjeta w-full max-w-md">
        <h1 className="text-4xl font-normal text-brown">{t("heading")}</h1>
        {campo("name", "text")}
        {campo("email", "email")}
        {campo("password", "password")}

        <button
          type="submit"
          className="btn-primario mt-8 w-full"
          data-cy="submit-registro"
        >
          {t("submit")}
        </button>

        <p className="mt-4 text-sm">
          {t("haveAccount")}{" "}
          <Link href={`/${locale}/login`} className="underline">
            {t("goToLogin")}
          </Link>
        </p>
      </form>
    </div>
  );
}
