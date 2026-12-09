# Fellowsheap email confirmation links

Supabase's default `{{ .ConfirmationURL }}` opens the project's Supabase `/auth/v1/verify` URL before redirecting to Fellowsheap. The redirect URL setting only controls the final destination. These templates instead open `/auth/confirm` on Fellowsheap and use Supabase's supported `TokenHash` / `verifyOtp` flow to create the browser session there.

## Activate after deploying the application

1. Deploy the application code containing `/auth/confirm` and the password recovery fix. **Do not change the templates before that route is available in production.**
2. In [Auth → URL Configuration](https://supabase.com/dashboard/project/rizfgfptsdeihozgwgee/auth/url-configuration), set **Site URL** to `https://www.fellowsheap.com` (no trailing slash). The apex domain redirects to this host. Retain existing allowed redirect URLs needed by the application; include `https://www.fellowsheap.com/reset-password` and `https://www.fellowsheap.com/profile/account**` for existing default links during the transition.
3. In [Auth → Email Templates](https://supabase.com/dashboard/project/rizfgfptsdeihozgwgee/auth/templates), replace each email's **body** with its corresponding checked-in HTML and save:

   | Dashboard template | File | Link type / destination |
   | --- | --- | --- |
   | Confirm signup | `supabase/templates/confirmation.html` | `email` → account setup (preserves student preference) |
   | Reset password | `supabase/templates/recovery.html` | `recovery` → new password |
   | Magic link | `supabase/templates/magic_link.html` | `email` → explore |
   | Invite user | `supabase/templates/invite.html` | `invite` → choose password |
   | Change email address | `supabase/templates/email_change.html` | `email_change` → account; may require both inbox confirmations |

   Leave the reauthentication template's numeric OTP and security notification templates unchanged.
4. Request **new** emails. Old emails keep their original Supabase URLs. Check the email button begins `https://www.fellowsheap.com/auth/confirm`, not `https://rizfgfptsdeihozgwgee.supabase.co`.
5. Test signup, recovery, magic link and invitation from a browser with no existing session, including recovery opened in a different browser from the request. Confirm it reaches the correct account and lets the recipient save a password. Test expired/used links, and an invalid link while signed into another account. Test both inboxes for secure email changes. Merely opening the page must not consume the token; the explicit confirmation button performs verification.

The connected Supabase tools do not expose hosted Auth configuration or template updates. These settings have **not** been applied by this code change. No Supabase management token should be placed in client code or shared in chat.

## Implementation notes

- The public page is exempt from welcome redirects. It waits for an explicit click so link scanners that only fetch the page do not consume single-use tokens.
- `verifyOtp` stores the session through the existing browser client before navigation. No PKCE verifier from the requesting browser is needed for the new token-hash links. Existing default links retain their current handling.
- Only allowlisted verification types and fixed internal destinations are accepted. An invalid link cannot fall back to an existing signed-in session.
- The token is removed from the address bar and history after the page reads it; refreshing then requires reopening the email. The page sends no referrer, is excluded from indexing and disables client Sentry/replay on direct email entry. Verification errors never display/log the token.
- Student metadata is a UI preference for onboarding only, never an authorization decision.
- These templates use the canonical production Site URL; development or preview projects should use separate Supabase project settings/templates. Do not switch the production Site URL to a preview host.

References: [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [token-hash verification](https://supabase.com/docs/guides/auth/auth-email-passwordless#signing-in-with-magic-link).
