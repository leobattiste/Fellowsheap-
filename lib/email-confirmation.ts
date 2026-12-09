import type { SupabaseClient } from "@supabase/supabase-js";

type Auth = Pick<SupabaseClient["auth"], "verifyOtp">;
type Link = { token_hash: string; type: "email" | "recovery" | "invite" | "email_change"; setup: boolean };
export const invalidEmailLink = "This email link is invalid or has expired. Request a new link and open the latest email.";

export function readEmailLink(search: string): Link | null {
  const params = new URLSearchParams(search);
  if ([...params.keys()].some((key) => !["token_hash", "type", "next"].includes(key) || params.getAll(key).length !== 1)) return null;
  const token_hash = params.get("token_hash") ?? "";
  const type = params.get("type");
  if (!/^[a-zA-Z0-9_-]{20,256}$/.test(token_hash) || !["email", "recovery", "invite", "email_change"].includes(type ?? "")) return null;
  if (params.has("next") && params.get("next") !== "account") return null;
  return { token_hash, type: type as Link["type"], setup: params.get("next") === "account" };
}

export async function confirmEmailLink(auth: Auth, link: Link | null) {
  if (!link) return { destination: null, message: invalidEmailLink };
  const { data, error } = await auth.verifyOtp({ token_hash: link.token_hash, type: link.type });
  if (error) return { destination: null, message: error.status === 429 ? "Too many attempts. Please wait a few minutes and try again." : invalidEmailLink };
  // Secure email changes can require confirmation from both inboxes.
  if (link.type === "email_change" && !data.session) return { destination: null, message: "Link confirmed. Check your other email inbox to finish changing your email address." };
  if (!data.session || !data.user) return { destination: null, message: invalidEmailLink };
  if (link.type === "recovery" || link.type === "invite") return { destination: "/reset-password", message: null };
  if (link.type === "email_change") return { destination: "/profile/account", message: null };
  // Student metadata only preserves an onboarding preference; it grants no permissions.
  if (link.setup) return { destination: `/profile/account?setup=1${data.user.user_metadata?.student === true ? "&student=1" : ""}`, message: null };
  return { destination: "/explore", message: null };
}
