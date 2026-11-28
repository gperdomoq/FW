import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MarcaHidratacion from "@/components/MarcaHidratacion";
import { AuthProvider } from "@/lib/auth-context";

// Fuentes del diseño: Inter para el texto y Playfair Display para los acentos en serif
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Convive",
  description: "Encuentra la zona de Bogotá que más te conviene para vivir",
};

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    // suppressHydrationWarning: extensiones como Grammarly o LanguageTool agregan atributos
    // al <html> y al <body> antes de que React cargue; sin esto sale una advertencia falsa.
    <html
      suppressHydrationWarning
      lang={locale}
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <AuthProvider>
            <Header />
            <main className="flex-1 flex flex-col">{children}</main>
            <Footer />
            <MarcaHidratacion />
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
