"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Car, BookOpen, LogOut, LogIn } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import LanguageSwitcher from "./LanguageSwitcher";
import { useI18n } from "@/i18n/I18nProvider";

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const getScrolled = () => window.scrollY > 8;
const getServerScrolled = () => false;

export default function Navbar() {
  const { data: session, status } = useSession();
  const { t } = useI18n();
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrolled,
    getServerScrolled,
  );

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav className="nav-bar" data-scrolled={scrolled} aria-label={t.nav.primary}>
      <div className="nav-inner">
        <Link href="/" className="nav-logo font-display" aria-label={t.nav.home}>
          ryvo<span>.</span>
        </Link>

        <div className="nav-end">
          <Link
            href="/vehicles"
            className="nav-link"
            aria-label={t.nav.vehicles}
            aria-current={isActive("/vehicles") ? "page" : undefined}
          >
            <Car size={14} aria-hidden="true" />
            <span className="nav-label">{t.nav.vehicles}</span>
          </Link>

          {status === "authenticated" && (
            <Link
              href="/bookings"
              className="nav-link"
              aria-label={t.nav.bookings}
              aria-current={isActive("/bookings") ? "page" : undefined}
            >
              <BookOpen size={14} aria-hidden="true" />
              <span className="nav-label">{t.nav.bookings}</span>
            </Link>
          )}

          <span className="nav-divider" aria-hidden="true" />

          <LanguageSwitcher />
          <ThemeToggle />

          {status === "loading" && <div className="nav-skeleton" />}

          {status === "authenticated" && session?.user && (
            <div className="nav-auth">
              {session.user.image && (
                <Image
                  src={session.user.image}
                  alt={session.user.name || t.nav.user}
                  width={30}
                  height={30}
                  style={{
                    borderRadius: "50%",
                    border: "1px solid var(--border-primary)",
                  }}
                />
              )}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="nav-link nav-link--quiet"
                aria-label={t.nav.signOut}
              >
                <LogOut size={14} aria-hidden="true" className="rtl-flip" />
                <span className="nav-label">{t.nav.signOut}</span>
              </button>
            </div>
          )}

          {status === "unauthenticated" && (
            <button
              onClick={() => signIn("google", { callbackUrl: "/vehicles" })}
              className="btn-primary"
              style={{ marginInlineStart: "8px" }}
            >
              <LogIn size={14} aria-hidden="true" className="rtl-flip" />
              {t.nav.signIn}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
