import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useMatbakh } from "@/components/matbakh/hooks";
import { getSupabaseClient } from "@/lib/supabase";
import { errorKey } from "@/lib/errors";

function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useMatbakh();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <section className="w-full max-w-md rounded-xl border bg-card p-7 shadow-sm">
        <Link to="/" className="mb-7 inline-flex items-center gap-2 text-xl font-bold">
          matbakh<span className="text-primary">.</span>
        </Link>
        {children}
        <p className="mt-8 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {t("copyright")}
        </p>
      </section>
    </main>
  );
}

function AuthError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
    >
      {message}
    </p>
  );
}

export function LoginPage() {
  const { t } = useMatbakh();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: authError } = await getSupabaseClient().auth.signInWithPassword({
        email,
        password,
      });
      if (authError) throw authError;
    } catch (reason) {
      setError(t(errorKey(reason, "authUnexpectedError")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold">{t("loginTitle")}</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">{t("loginDescription")}</p>
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <label className="block space-y-1.5 text-sm">
          {t("email")}
          <input
            className="w-full rounded-md border bg-background px-3 py-2.5"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          {t("password")}
          <input
            className="w-full rounded-md border bg-background px-3 py-2.5"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <AuthError message={error} />}
        <Button className="w-full" disabled={busy}>
          {busy ? t("loading") : t("login")}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link className="text-primary underline-offset-4 hover:underline" to="/signup">
          {t("signup")}
        </Link>
      </p>
    </AuthLayout>
  );
}

export function SignupPage() {
  const { t } = useMatbakh();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { data, error: authError } = await getSupabaseClient().auth.signUp({
        email,
        password,
      });
      if (authError) throw authError;
      if (!data.session) setMessage(t("confirmEmail"));
    } catch (reason) {
      setError(t(errorKey(reason, "authUnexpectedError")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold">{t("signupTitle")}</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">{t("signupDescription")}</p>
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <label className="block space-y-1.5 text-sm">
          {t("email")}
          <input
            className="w-full rounded-md border bg-background px-3 py-2.5"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          {t("password")}
          <input
            className="w-full rounded-md border bg-background px-3 py-2.5"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <AuthError message={error} />}
        {message && (
          <p role="status" className="rounded-md border bg-muted p-3 text-sm">
            {message}
          </p>
        )}
        <Button className="w-full" disabled={busy}>
          {busy ? t("loading") : t("signup")}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link className="text-primary underline-offset-4 hover:underline" to="/login">
          {t("login")}
        </Link>
      </p>
    </AuthLayout>
  );
}
