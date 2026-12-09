# Code-only email authentication rollout

## Prepared changes

- Signup: `signUp` sends a Supabase confirmation code; the app verifies with `verifyOtp({ email, token, type: 'email' })` before profile setup.
- Sign-in: existing users request a code with account creation disabled; verification establishes the session without a PKCE verifier or email redirect.
- Forgotten passwords: sign in with an email code, then change the password in Settings. There is no password-reset action link.
- Settings → Change password: send a code to the server-verified current account email. Recheck the current account, verify the one-time email code and matching account ID, require a real returned session, then update the password. Incorrect/expired/reused codes cannot reach the update step. The browser client retains the new verified session.
- School verification: uses the existing database code verifier; the email and UI no longer include a link. The API sends the published Resend `fellowsheap-school-code` template with `CODE` supplied only by the server.
- Six Supabase Auth templates and seven security notification templates use a Fellowsheap text wordmark in Sunshiney. Email clients without web-font support render the declared cursive fallback; exact Sunshiney rendering cannot be forced in every mail client without changing the logo to an image, which was not requested.

## Completed external setup

Resend template `fellowsheap-school-code` was created and published, ID `51fcb977-b835-4a6b-aa5b-321b3f41c2db`. Its subject contains no OTP. It has a plain-text counterpart and one required `CODE` variable. Publishing it does not change old application deployments, which still send their inline template.

Supabase SMTP already delivers through Resend. Supabase Auth uses its own email bodies even when Resend is the SMTP provider; publishing a Resend template alone cannot change Auth messages.

## Supabase configuration

The Supabase configuration was applied and all 37 fields were read back successfully through a one-time Vercel production build using the sensitive `SUPABASE_ACCESS_TOKEN` stored in Vercel. Deployment `dpl_EFjxgoA4AgK7AixwPLqkgWVXprv1` completed successfully. The token was not printed or copied into source code. The build waits for configuration propagation before checking read-back.

The exact PATCH payload is `supabase/auth-email-config.json`. All 37 keys were checked against the current Supabase Management API schema. It preserves existing SMTP settings, switches all six authentication templates to `{{ .Token }}` with no authentication links, configures six-digit codes and a 10-minute Auth expiry, keeps signup confirmation enabled, enables secure password-change reauthentication and seven security notification categories. School codes retain the existing 15-minute database expiry.

From a trusted shell with the Supabase personal access token securely supplied as `SUPABASE_ACCESS_TOKEN`, run:

```sh
node scripts/apply-code-auth.mjs
```

Do not paste the token into chat or commit it. The script backs up only the fields it changes to a git-ignored local file, applies the payload, reads the configuration back and checks every changed value. It does not request, print or modify SMTP credentials. An existing signed-in session younger than 24 hours is considered recent by Supabase's native secure-password setting; the app additionally verifies a code before every password change regardless of session age.

Dashboard alternative: save the six bodies/subjects under Auth → Email Templates, set OTP length to 6, expiry to 600 seconds, keep email confirmation enabled, configure the security notification bodies and enable their switches. Then inspect the actual settings to verify them before deployment.

## Deployment sequence

1. Configure Supabase and verify the read-back. Confirm the published Resend school template is available to the existing sending key/domain.
2. Merge this branch and wait for Vercel production readiness. Do not deploy the code-only UI against link-only emails.
3. Use explicitly selected test recipients for a real signup and sign-in code test. Confirm Gmail/Outlook/college delivery, actual code-only content and Sunshiney fallback behavior. These tests have not been sent automatically.
4. Test a code requested on one device and entered on another; invalid, expired and replayed codes; signup resend; stale/signed-out sessions; Settings password changes; and school verification. Make sure no password update is made after a failed code or account switch.
5. Reconcile/close the older link-based auth PR #2 rather than deploying its competing link templates later.

## Scope and limits

Email changes, invitations and additional verification methods have templates ready, but do not gain new application workflows merely because a template exists. Marketing templates and Pheelm templates were not changed. Existing sender-domain and receiving issues from the email audit remain separate: the school API still uses the configured `RESEND_FROM`, whose domain must be permitted by its key. No new emails were sent during automated tests. The Supabase prerequisite is complete and the code-based version is deployed. The configuration script is a maintenance tool, not part of the normal application build command.
