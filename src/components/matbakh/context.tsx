import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { translate, type Language, type Period, type TranslationKey } from "@/lib/matbakh";
import { AppContext, type AppState, type Profile } from "./hooks";
import { getSupabaseClient } from "@/lib/supabase";
import { tunisToday } from "@/lib/tunis-time";
import { errorKey } from "@/lib/errors";

function useAppState(): AppState {
  const [lang, setLang] = useState<Language>("fr");
  const [dark, setDark] = useState(false);
  const [period, setPeriod] = useState<Period>("today");
  const [range, setRange] = useState(() => {
    const today = tunisToday();
    return { from: today, to: today };
  });
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<TranslationKey | null>(null);

  // The role lives on profiles (id = auth user id). A trigger creates the row at
  // sign-up, so a missing row means the database is not set up as expected.
  const loadProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await getSupabaseClient()
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      setProfile(data);
      setAuthError(data ? null : "profileMissing");
    } catch (error) {
      setProfile(null);
      setAuthError(errorKey(error, "profileLoadError"));
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    await loadProfile(user.id);
  }, [loadProfile, user]);

  const signOut = useCallback(async () => {
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) throw error;
  }, []);

  useEffect(() => {
    let active = true;
    let client;
    try {
      client = getSupabaseClient();
    } catch (error) {
      console.error(error);
      setAuthError("authConfigError");
      setAuthLoading(false);
      return;
    }

    const applySession = (session: Session | null) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        setAuthLoading(true);
        void loadProfile(nextUser.id).finally(() => {
          if (active) setAuthLoading(false);
        });
      } else {
        setProfile(null);
        setAuthError(null);
        setAuthLoading(false);
      }
    };

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        applySession(data.session);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAuthError(errorKey(error, "sessionError"));
        setAuthLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  return useMemo(
    () => ({
      lang,
      setLang,
      dark,
      setDark,
      period,
      setPeriod,
      range,
      setRange,
      user,
      profile,
      authLoading,
      authError,
      refreshProfile,
      signOut,
      t: (key: TranslationKey) => translate(key, lang),
    }),
    [lang, dark, period, range, user, profile, authLoading, authError, refreshProfile, signOut],
  );
}

export function MatbakhProvider({ children }: { children: ReactNode }) {
  const state = useAppState();
  return <AppContext.Provider value={state}>{children}</AppContext.Provider>;
}
