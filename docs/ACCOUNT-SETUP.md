# Account setup

Job Match Lab works as a guest without any provider configuration. Google, GitHub
and LinkedIn sign-in become available independently after their credentials are
configured in Cloudflare Pages production.

## Provider registration

Use the production origin `https://job-match-lab.pages.dev`. Register these exact
callback URLs with the corresponding providers.

| Provider | Callback | Cloudflare secrets |
| --- | --- | --- |
| Google | `https://job-match-lab.pages.dev/api/auth/google/callback` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| GitHub | `https://job-match-lab.pages.dev/api/auth/github/callback` | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |
| LinkedIn | `https://job-match-lab.pages.dev/api/auth/linkedin/callback` | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` |

- Google Cloud Console requires a web application OAuth client and a configured
  consent screen. Testing mode restricts access to test users. Review the
  publishing and verification requirements before opening access.
- GitHub Settings → Developer settings → OAuth Apps → New OAuth App. Set the
  authorization callback URL as shown above. Device flow is unnecessary.
- LinkedIn Developer Portal requires an app associated with a LinkedIn Page.
  Request **Sign In with LinkedIn using OpenID Connect** under Products and
  configure the callback in Auth. Approval can depend on LinkedIn.

Store the values as encrypted production secrets in Pages Settings → Variables
and Secrets. Alternatively run `./scripts/configure-auth-provider.ps1 -Provider
Google` from an authenticated Wrangler terminal. The helper prompts securely
for the values and never writes them to the repository. Redeploy after changing
secrets. Do not paste credentials into chat, commits, or public evidence.

The existing `AUTH_RATE_SECRET` is a random encrypted production secret used
to pseudonymize rate-limit keys. Keep it private. Rotating it resets the effective
rate-limit keys. The D1 database is bound as `DB` in `wrangler.json`. Apply
migrations before deploying code that requires them.

## Data and security

- Each provider identity is keyed by its stable provider subject. Accounts never
  merge automatically by email. Sign in first and connect another provider from
  the account dialog to use the same workspace across methods.
- Session cookies are Secure, HttpOnly and SameSite=Lax on HTTPS. The server
  stores session token hashes. OAuth state is single-use and expires after ten
  minutes. Google and GitHub use PKCE. Google and LinkedIn ID tokens are checked
  for signature, issuer, audience, expiry and nonce.
- Connecting an identity and deleting an account require a sign-in within the
  last 15 minutes. Sign out and sign in again if prompted. Deletion revokes all
  sessions and removes the server profile and identities.
- Only explicitly saved display name, country and confirmed skills go to D1.
  Resumes, application records, saved jobs and other workspace data stay in
  browser storage, separated by account on that browser. They are not synced
  across devices. Guest data stays separate unless profile settings are copied.
  Clearing local workspace data on one device does not clear other devices.
- Browser storage is not encrypted by this app. Use a trusted device and choose
  the local removal option when signing out on a shared device.
- Preview environments do not receive the production D1 binding. OAuth is
  disabled until a separate origin, database and secrets are configured.

## Verification

Run `npm test`, `npm run build` and `npm run check:functions`. The account tests
use an in-memory SQLite database and mocked provider responses. The browser check
uses mocked account endpoints and checks account switching. A real provider
round-trip still needs a registered client and an authorized test account.

Official references
- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
- [GitHub OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [LinkedIn OpenID Connect](https://learn.microsoft.com/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2)
- [Cloudflare Pages secrets](https://developers.cloudflare.com/pages/functions/bindings/#secrets)
