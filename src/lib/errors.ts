import type { TranslationKey } from "@/lib/matbakh";

type ErrorLike = {
  message?: unknown;
  code?: unknown;
  status?: unknown;
  name?: unknown;
  context?: unknown;
};

function text(value: unknown) {
  return typeof value === "string" ? value.toLowerCase() : "";
}

/**
 * Turn a Supabase, network or edge-function error into a translated message key,
 * so users never see a raw technical error. The original error is still logged.
 */
export function errorKey(error: unknown, fallback: TranslationKey): TranslationKey {
  console.error(error);
  if (!error || typeof error !== "object") return fallback;
  const e = error as ErrorLike;
  const message = text(e.message);
  const name = text(e.name);
  const code = typeof e.code === "string" ? e.code : "";
  const status = typeof e.status === "number" ? e.status : 0;

  if (name === "functionsfetcherror" || name === "functionsrelayerror") return "errorSellerService";
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("load failed")
  )
    return "errorNetwork";
  if (message.includes("invalid login credentials")) return "errorInvalidLogin";
  if (message.includes("email not confirmed")) return "errorEmailNotConfirmed";
  if (
    code === "email_exists" ||
    message.includes("email_exists") ||
    (message.includes("already") && (message.includes("registered") || message.includes("exists")))
  )
    return "errorEmailTaken";
  if (message.includes("password") && (message.includes("weak") || message.includes("at least")))
    return "errorWeakPassword";
  if (
    message.includes("not_allowed") ||
    code === "42501" ||
    code === "PGRST301" ||
    status === 401 ||
    status === 403
  )
    return "errorForbidden";
  if (name === "functionshttperror") return "errorSellerService";
  return fallback;
}

/** Edge-function errors carry the response; read its JSON message to classify it. */
export async function withFunctionMessage(error: unknown): Promise<unknown> {
  const context = (error as ErrorLike | null)?.context;
  if (context instanceof Response) {
    try {
      const body = (await context.clone().json()) as { error?: unknown; message?: unknown };
      const message = body.error ?? body.message;
      if (typeof message === "string") {
        return Object.assign(new Error(message), {
          name: "FunctionsHttpError",
          status: context.status,
        });
      }
    } catch {
      // Not JSON: keep the original error.
    }
  }
  return error;
}
