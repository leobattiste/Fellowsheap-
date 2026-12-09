import type { SupabaseClient } from "@supabase/supabase-js";
type Auth = SupabaseClient["auth"];
export function codeError(error: unknown) {
  const e = error as { status?: number; code?: string };
  if (e?.status === 429) return "Too many attempts. Wait a few minutes and try again.";
  return "We couldn't verify that code. Use the latest code, or request a new one.";
}
export async function requestEmailCode(auth: Pick<Auth, "signInWithOtp">, email: string) {
  return auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: false } });
}
export async function verifyEmailCode(auth: Pick<Auth, "verifyOtp">, email: string, code: string) {
  if (!/^\d{6}$/.test(code.trim())) return { user: null, error: "Enter the 6-digit code." };
  const result = await auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "email" });
  if (result.error || !result.data.user || !result.data.session) return { user: null, error: codeError(result.error) };
  return { user: result.data.user, error: null };
}
export async function changePasswordWithCode(auth: Pick<Auth, "getUser" | "verifyOtp" | "updateUser">, expected: { id: string; email: string }, code: string, password: string) {
  if (password.length < 8) return { saved: false, error: "Use at least 8 characters." };
  const current = await auth.getUser();
  if (current.error || current.data.user?.id !== expected.id || current.data.user.email?.toLowerCase() !== expected.email.toLowerCase()) return { saved: false, error: "Your account changed. Sign in again and request a new code." };
  const verified = await verifyEmailCode(auth, expected.email, code);
  if (verified.error || verified.user?.id !== expected.id) return { saved: false, error: verified.error ?? "Request a new code for this account." };
  const result = await auth.updateUser({ password });
  return { saved: !result.error, error: result.error ? "We couldn't update your password. Request a new code and try again. Your password must meet the account requirements." : null };
}
