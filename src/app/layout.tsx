import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Instrument_Serif,
  IBM_Plex_Sans_Arabic,
} from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/ui/SessionProvider";
import ThemeProvider from "@/components/ui/ThemeProvider";
import Navbar from "@/components/ui/Navbar";
import I18nProvider from "@/i18n/I18nProvider";
import { dirOf } from "@/i18n/config";
import { getT } from "@/i18n/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t.meta.title,
    description: t.meta.description,
    keywords: ["vehicle booking", "car rental", "UAE", "Dubai", "Abu Dhabi"],
    openGraph: {
      title: t.meta.title,
      description: t.meta.shortDescription,
      images: ["/og-image.png"],
      type: "website",
      url: "https://ryvo-lux.vercel.app",
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.title,
      description: t.meta.shortDescription,
      images: ["/og-image.png"],
    },
    icons: {
      icon: "/favicon.ico",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale } = await getT();

  return (
    <html lang={locale} dir={dirOf(locale)} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} ${plexArabic.variable} antialiased`}
      >
        <ThemeProvider>
          <I18nProvider locale={locale}>
            <SessionProvider>
              <Navbar />
              <div style={{ paddingTop: "var(--nav-h)" }}>{children}</div>
            </SessionProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
