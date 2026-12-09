"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import { setLocale } from "@/i18n/actions";
import { useI18n } from "@/i18n/I18nProvider";

export default function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const next = locale === "en" ? "ar" : "en";

  return (
    <button
      type="button"
      className="nav-link"
      aria-label={t.language.switchLabel}
      disabled={pending}
      style={{ opacity: pending ? 0.6 : 1 }}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
    >
      <Languages size={14} aria-hidden="true" />
      <span className="nav-label" lang={next}>
        {t.language.targetName}
      </span>
    </button>
  );
}
