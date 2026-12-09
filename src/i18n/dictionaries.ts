import type { Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { ar } from "./dictionaries/ar";

export type { Dictionary };

export const dictionaries: Record<Locale, Dictionary> = { en, ar };
