"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import Campo from "./Campo";
import { ConfirmarDialogo } from "./ConfirmarDialogo";

function validate(field: string, value: string): string {
  switch (field) {
    case "name":
      return value.trim().length >= 2 ? "" : "minLength";
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "invalidEmail";
    case "newPassword":
      return value.length === 0 || value.length >= 8 ? "" : "shortPassword";
    default:
      return "";
  }
}

function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default function PerfilForm() {
  const t = useTranslations("Perfil");
  const locale = useLocale();
  const router = useRouter();
  const { user, loading, updateProfile, deleteAccount } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    university: "",
    bio: "",
    currentPassword: "",
    newPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!user) return;
    Promise.resolve().then(() => {
      setForm({
        name: user.name,
        email: user.email,
        university: user.university ?? "",
        bio: user.bio ?? "",
        currentPassword: "",
        newPassword: "",
      });
    });
  }, [user]);

  if (loading) return null;

  if (!user) {
    return (
      <p className="px-8 py-10">
        {t("needLogin")}{" "}
        <Link href={`/${locale}/login`} className="underline">
          {t("goLogin")}
        </Link>
      </p>
    );
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMensaje("");
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(name, value) }));
    }
  }

  function handleBlur(
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: validate(name, value) }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const nuevosErrores: Record<string, string> = {};
    for (const field of ["name", "email", "newPassword"] as const) {
      const error = validate(field, form[field]);
      if (error) nuevosErrores[field] = error;
    }
    // el back pide la clave actual para poder cambiar la clave
    if (form.newPassword && !form.currentPassword) {
      nuevosErrores.currentPassword = "currentRequired";
    }
    setErrors(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setEnviando(true);
    const result = await updateProfile({
      name: form.name.trim(),
      email: form.email.trim(),
      university: form.university.trim(),
      bio: form.bio.trim(),
      currentPassword: form.currentPassword || undefined,
      newPassword: form.newPassword || undefined,
    });
    setEnviando(false);

    if (!result.ok) {
      // cada código del back cae en el campo que corresponde
      if (result.error === "emailTaken") setErrors({ email: "emailTaken" });
      else if (result.error === "wrongPassword") {
        setErrors({ currentPassword: "wrongPassword" });
      } else setErrors({ name: "generic" });
      return;
    }
    setForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
    setMensaje(t("saved"));
  }

  async function handleConfirmDelete() {
    const result = await deleteAccount(deletePassword);
    if (!result.ok) {
      setDeleteError(result.error === "wrongPassword" ? "wrongPassword" : "generic");
      return;
    }
    router.push(`/${locale}`);
  }

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <h1 className="text-5xl font-normal text-brown">{t("heading")}</h1>
        <p className="mt-1 text-sm text-espresso-muted">{t("subtitle")}</p>

        <div className="tarjeta mt-6">
          <div className="mb-6 flex items-center gap-3 border-b border-tan pb-6">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-sm font-semibold text-cream"
            >
              {iniciales(form.name || user.name)}
            </div>
            <div>
              <p className="font-semibold text-brown">{form.name || user.name}</p>
              <p className="text-sm text-espresso-muted">{form.email || user.email}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <Campo
              name="name"
              label={t("name")}
              value={form.name}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.name ? t(`errors.${errors.name}`) : undefined}
            />
            <Campo
              name="email"
              type="email"
              label={t("email")}
              value={form.email}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.email ? t(`errors.${errors.email}`) : undefined}
            />
            <Campo
              name="university"
              label={t("university")}
              value={form.university}
              onChange={handleChange}
            />
            <Campo
              name="bio"
              label={t("bio")}
              value={form.bio}
              onChange={handleChange}
              textarea
            />
            <Campo
              name="newPassword"
              type="password"
              label={t("newPassword")}
              value={form.newPassword}
              onChange={handleChange}
              onBlur={handleBlur}
              error={
                errors.newPassword ? t(`errors.${errors.newPassword}`) : undefined
              }
            />
            {/* la clave actual solo se pide si van a cambiar la clave */}
            {form.newPassword && (
              <Campo
                name="currentPassword"
                type="password"
                label={t("currentPassword")}
                value={form.currentPassword}
                onChange={handleChange}
                error={
                  errors.currentPassword
                    ? t(`errors.${errors.currentPassword}`)
                    : undefined
                }
              />
            )}

            {mensaje && (
              <p role="status" className="mt-4 text-sm text-forest" data-cy="mensaje-perfil">
                {mensaje}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              data-cy="submit-perfil"
              className="btn-primario mt-6 w-full"
            >
              {t("save")}
            </button>
          </form>
        </div>

        <div className="tarjeta mt-6 border-red-200">
          <h2 className="text-lg font-semibold text-red-800">{t("dangerZoneTitle")}</h2>
          <p className="mt-1 text-sm text-espresso-muted">{t("dangerZoneBody")}</p>

          <div className="mt-4 flex items-center justify-between border-t border-tan pt-4">
            <div>
              <p className="font-medium text-brown">{t("deleteAccountTitle")}</p>
              <p className="text-sm text-espresso-muted">{t("deleteAccountBody")}</p>
            </div>
            <button
              type="button"
              data-cy="btn-abrir-eliminar-cuenta"
              onClick={() => {
                setDeletePassword("");
                setDeleteError("");
                setDeleteOpen(true);
              }}
              className="rounded-full bg-red-800 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-900"
            >
              {t("deleteAccount")}
            </button>
          </div>
        </div>
      </div>

      <ConfirmarDialogo
        open={deleteOpen}
        titleId="confirm-delete-title"
        title={t("confirmDeleteTitle")}
        body={t("confirmDeleteBody")}
        confirmLabel={t("deleteAccount")}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      >
        <label htmlFor="delete-current-password" className="mb-1 block text-sm font-medium">
          {t("currentPassword")}
        </label>
        <input
          id="delete-current-password"
          type="password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
          aria-invalid={Boolean(deleteError)}
          aria-describedby={deleteError ? "delete-password-error" : undefined}
          data-cy="input-delete-password"
          className="w-full rounded border border-tan px-3 py-2 text-sm"
        />
        {deleteError && (
          <p
            id="delete-password-error"
            role="alert"
            className="mt-1 text-xs text-red-600"
            data-cy="error-delete-password"
          >
            {t(`errors.${deleteError}`)}
          </p>
        )}
      </ConfirmarDialogo>
    </div>
  );
}