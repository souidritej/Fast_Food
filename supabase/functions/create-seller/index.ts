// Supabase Edge Function: create a "Serveur" (role seller) account.
// Called from the Équipe page with supabase.functions.invoke('create-seller',
// { body: { email, password, full_name } }). Only an owner may call it, and it can
// only ever create role 'seller'.
//
// Deploy: supabase functions deploy create-seller
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by
// Supabase at runtime. Never copy the service-role key into the app or the repo.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return reply(500, { error: "Function not configured" });

  // 1. The caller must be a signed-in owner.
  const authorization = req.headers.get("Authorization") ?? "";
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: auth, error: authError } = await caller.auth.getUser();
  if (authError || !auth.user) return reply(401, { error: "not_allowed: sign in first" });
  const { data: me } = await caller
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (me?.role !== "owner") return reply(403, { error: "not_allowed: owner only" });

  // 2. Validate the input. Any "role" in the body is ignored.
  let body: { email?: unknown; password?: unknown; full_name?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: "Invalid JSON body" });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  if (!email || !fullName) return reply(400, { error: "Email and full_name are required" });
  if (password.length < 8) return reply(400, { error: "Password should be at least 8 characters" });

  // 3. Create the login, then force the profile to role seller.
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    const message = createError?.message ?? "Could not create user";
    const taken =
      createError?.code === "email_exists" || /already (been )?registered|exists/i.test(message);
    return reply(taken ? 409 : 400, {
      error: taken ? "A user with this email address has already been registered" : message,
    });
  }

  // The sign-up trigger already inserted the profile; make sure it is a seller.
  const { error: profileError } = await admin.from("profiles").upsert({
    id: created.user.id,
    email,
    full_name: fullName,
    role: "seller",
    active: true,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return reply(500, { error: profileError.message });
  }

  return reply(200, { id: created.user.id, email, full_name: fullName, role: "seller" });
});
