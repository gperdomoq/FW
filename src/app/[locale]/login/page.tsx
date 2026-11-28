"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const t = useTranslations("Login");
  const locale = useLocale();
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  // evita mandar el login dos veces si hacen doble clic (y gastar el throttle)
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setEnviando(true);

    const result = await login(email, password);
    setEnviando(false);

    if (!result.ok) {
      // el mensaje depende del error: credenciales, demasiados intentos o back caído
      setError(t(`errors.${result.error ?? "generic"}`));
      return;
    }
    router.push(`/${locale}/zonas`);
  }

  return (
    <div className="flex justify-center px-4 py-10">
      <form onSubmit={handleSubmit} className="tarjeta w-full max-w-md">
        <h1 className="text-4xl font-normal text-brown">{t("heading")}</h1>

        <label htmlFor="email" className="mt-6 block font-semibold">
          {t("email")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          data-cy="input-email"
          className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
        />

        <label htmlFor="password" className="mt-4 block font-semibold">
          {t("password")}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          data-cy="input-password"
          className="mt-1 w-full rounded-lg border border-tan bg-cream px-3 py-2"
        />

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700" data-cy="error-login">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          data-cy="submit-login"
          className="btn-primario mt-8 w-full"
        >
          {t("submit")}
        </button>

        <p className="mt-4 text-sm">
          {t("noAccount")}{" "}
          <Link href={`/${locale}/registro`} className="underline">
            {t("goToRegistro")}
          </Link>
        </p>
      </form>
    </div>
  );
}