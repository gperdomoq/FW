import type { ReactElement } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { AuthProvider } from "@/lib/auth-context";
import es from "@/messages/es.json";

/**
 * Envuelve cada componente con lo mismo que tiene en producción:
 * NextIntlClientProvider (para que useTranslations()/useLocale() funcionen)
 * y AuthProvider (para que useAuth() funcione). Usamos los mensajes reales
 * de es.json en vez de mocks, así una prueba también detecta una clave de
 * traducción rota o faltante.
 */
function AllProviders({ children }: { children: React.ReactNode }) {
  return (
    <NextIntlClientProvider locale="es" messages={es}>
      <AuthProvider>{children}</AuthProvider>
    </NextIntlClientProvider>
  );
}

function customRender(ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) {
  return render(ui, { wrapper: AllProviders, ...options });
}

export * from "@testing-library/react";
export { customRender as render };
