import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/ui/SessionProvider";
import ThemeProvider from "@/components/ui/ThemeProvider";
import Navbar from "@/components/ui/Navbar";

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

export const metadata: Metadata = {
  title: "Ryvo — Premium Vehicle Booking",
  description:
    "Book premium vehicles instantly. Sedans, SUVs, luxury cars, bikes and more.",
  keywords: ["vehicle booking", "car rental", "UAE", "Dubai", "Abu Dhabi"],
  openGraph: {
    title: "Ryvo — Premium Vehicle Booking",
    description: "Book premium vehicles instantly.",
    images: ["/og-image.png"],
    type: "website",
    url: "https://ryvo-lux.vercel.app",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ryvo — Premium Vehicle Booking",
    description: "Book premium vehicles instantly.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} antialiased`}
      >
        <ThemeProvider>
          <SessionProvider>
            <Navbar />
            <div style={{ paddingTop: "var(--nav-h)" }}>{children}</div>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
