import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";
import { locale, type Language, type Period, type TranslationKey } from "@/lib/matbakh";
import type { Database, PaymentMethod } from "@/lib/database.types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export type AuthState = {
  user: User | null;
  profile: Profile | null;
  authLoading: boolean;
  authError: TranslationKey | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

export type AppState = AuthState & {
  lang: Language;
  setLang: (lang: Language) => void;
  dark: boolean;
  setDark: (dark: boolean | ((dark: boolean) => boolean)) => void;
  period: Period;
  setPeriod: (period: Period) => void;
  range: { from: string; to: string };
  setRange: (range: { from: string; to: string }) => void;
  t: (key: TranslationKey) => string;
};

export const AppContext = createContext<AppState | null>(null);

export function useMatbakh() {
  const context = useContext(AppContext);
  if (!context) throw new Error("MatbakhProvider is required");
  return context;
}

/** Translated labels for payment methods. */
export function useLabels() {
  const { t } = useMatbakh();
  return {
    payment: (value: PaymentMethod) => t(value),
  };
}

/** Format a YYYY-MM-DD date in the current language (dates are Tunis days). */
export function useDateFormat(options: Intl.DateTimeFormatOptions) {
  const { lang } = useMatbakh();
  const format = new Intl.DateTimeFormat(locale(lang), { ...options, timeZone: "UTC" });
  return (day: string) => format.format(new Date(`${day.slice(0, 10)}T00:00:00Z`));
}
