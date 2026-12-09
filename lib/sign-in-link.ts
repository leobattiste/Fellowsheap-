import type { SupabaseClient } from "@supabase/supabase-js";

export async function sendSignInLink(auth: Pick<SupabaseClient["auth"], "signInWithOtp">, email: string, origin: string) {
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !/^\S+@\S+\.\S+$/.test(normalized)) return { sent: false, limited: false, message: "Enter a valid email address." };
  const { error } = await auth.signInWithOtp({
    email: normalized,
    options: {
      shouldCreateUser: false,
      // Reuse the existing signup confirmation return path / allowlist entry.
      emailRedirectTo: `${origin}/profile/account?setup=1`,
    },
  });
  if (error?.status === 429) return { sent: false, limited: true, message: "Too many requests. Please wait a minute before requesting another link." };
  // Do not reveal whether an email address has an account.
  if (error && !["user_not_found", "signup_disabled", "otp_disabled"].includes(error.code ?? "")) return { sent: false, limited: false, message: "We couldn't send your sign-in link. Please try again shortly." };
  return { sent: true, limited: false, message: null };
}
