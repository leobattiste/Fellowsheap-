import type { SupabaseClient } from "@supabase/supabase-js";

type Auth = Pick<SupabaseClient["auth"], "initialize" | "getSession" | "getUser" | "updateUser">;
export const freshLinkMessage = "This reset link is expired or couldn't be verified. Request a new link, then open the latest email in the same browser and on the same site where you requested it.";
export function authFeedback(error: unknown) {
  const e = error as { code?: string; status?: number; message?: string } | null;
  if (e?.status === 429 || /rate.limit|too many requests/i.test(e?.message ?? "")) return "Too many attempts. Please wait a few minutes before trying again.";
  if (["bad_code_verifier", "flow_state_not_found", "flow_state_expired", "otp_expired", "session_not_found"].includes(e?.code ?? "") || /auth session missing/i.test(e?.message ?? "")) return freshLinkMessage;
  return e?.message ?? "We couldn't connect. Please try again.";
}
export async function checkPasswordSession(auth: Auth) {
  // The browser client exchanges the PKCE code automatically. Await it, never exchange twice.
  const initialized = await auth.initialize();
  if (initialized.error) return { ready: false, message: authFeedback(initialized.error) };
  const { data, error } = await auth.getSession();
  if (error) return { ready: false, message: authFeedback(error) };
  if (!data.session) return { ready: false, message: freshLinkMessage };
  const user = await auth.getUser();
  if (user.error || !user.data.user) return { ready: false, message: user.error ? authFeedback(user.error) : freshLinkMessage };
  return { ready: true, message: null };
}
export async function savePassword(auth: Auth, password: string) {
  const session = await checkPasswordSession(auth);
  if (!session.ready) return { saved: false, sessionMissing: true, message: session.message };
  const { error } = await auth.updateUser({ password });
  if (error) return { saved: false, sessionMissing: /auth session missing/i.test(error.message) || error.code === "session_not_found", message: authFeedback(error) };
  return { saved: true, sessionMissing: false, message: null };
}
