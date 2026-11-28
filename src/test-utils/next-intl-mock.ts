import type { ReactNode } from "react";
import esMessages from "@/messages/es.json";

type Messages = Record<string, unknown>;

function getNested(obj: Messages, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (acc, key) => (acc && typeof acc === "object" ? (acc as Messages)[key] : undefined),
      obj,
    );
}

function interpolate(template: string, values?: Record<string, unknown>): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/**
 * Mock de next-intl para Jest: en vez de cargar el paquete real (que se
 * distribuye en ESM puro y next/jest no logra transformar en Windows), este
 * mock lee directamente de src/messages/es.json — así las pruebas siguen
 * verificando el texto real que ve el usuario, sin depender del runtime de
 * next-intl.
 */
export function useTranslations(namespace?: string) {
  function t(key: string, values?: Record<string, unknown>): string {
    const fullPath = namespace ? `${namespace}.${key}` : key;
    const value = getNested(esMessages as Messages, fullPath);
    if (typeof value !== "string") return fullPath;
    return interpolate(value, values);
  }

  t.raw = (key: string): unknown => {
    const fullPath = namespace ? `${namespace}.${key}` : key;
    return getNested(esMessages as Messages, fullPath);
  };

  return t;
}

export function useLocale(): string {
  return "es";
}

export function NextIntlClientProvider({ children }: { children: ReactNode }) {
  return children;
}
