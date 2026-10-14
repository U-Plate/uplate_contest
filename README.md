# UPlate contest website

Students sign in with Google or Apple to enter a marketing contest, then install
UPlate and use the same provider account. Website entries are attached to the
verified Firebase UID; Apple Hide My Email works without asking for a second
email address. Referral signup uses the verified provider email too.

Apple sign-in uses Apple's JavaScript SDK in popup mode on both phones and
desktop. Safari can show Apple's native confirmation sheet over the contest
page; other browsers can show an Apple popup. The result is exchanged with
Firebase using `signInWithCredential`, preserving the same Firebase identity.
Apple never uses Firebase's `/__/auth/handler` intermediary in this new flow.

Google still uses a directly opened popup on desktop and a Firebase redirect on
mobile, saving the contest and referral context in sessionStorage first. Known
social-app browsers show instructions to open Safari/Chrome and a copy-link
button. Google popup blocking offers a redirect fallback; Apple popup blocking
asks the user to allow popups or use an external browser, rather than falling
back to the unwanted Firebase handler.

Apple's SDK and SHA-256 nonce are prepared before the button is enabled. The
popup opens synchronously from the click, avoiding loss of browser user
activation. Every attempt has fresh random state and nonce. State is checked
before the credential exchange, and Firebase validates Apple's signed token and
the raw nonce. Tokens and nonces are neither logged nor saved in browser storage.
A failed script load has an explicit retry; cancelling never creates an entry.

## Required setup before shipping

All authentication uses the existing project **boilerfuel-hello-world**. Keep the
web and native app in this project. Production defaults to
`authDomain: contest.u-plate.com`; that domain must actually serve Firebase's
reserved authentication helpers. GitHub Pages alone cannot do this.

### 1. Backend database and deployment

Apply `../uplate_backend/sql/contest-account-identity.sql` **once** to each D1
environment you will deploy. Production's D1 database is `purdue`; beta is
`uplate-beta` (see that repo's wrangler.toml). From `uplate_backend`, production:

```sh
npx wrangler d1 execute purdue --env production --remote --file sql/contest-account-identity.sql
```

This adds nullable `contestantUid`, nullable `claimedDeviceHash`, and a partial
unique index. Existing entries remain intact. Alternatively, the backend's
existing admin `ensureSchema` operation runs the guarded migration; do not run
both methods without checking the columns first. Then deploy the backend changes
using your normal beta/production process. Ensure `FIREBASE_PROJECT_ID` remains
`boilerfuel-hello-world` in the deployed environment.

New website joins and referrer registration require POST plus a real Firebase ID
token. They no longer accept an arbitrary typed email as proof of identity.
Deploy the updated site in the same release window: the old email form will no
longer join after this backend change. Existing email-only participant records
can still be completed by older app versions. UID-bound entries require the
updated app; unsigned clients cannot access them.

### 2. A separate Firebase Hosting site

Create or select a **separate contest site** inside boilerfuel-hello-world. Do not
reuse the main app's hosting site. With the Firebase CLI installed and logged in,
run these from `uplate_contest` (replace CONTEST_SITE_ID with your site's ID):

```sh
firebase hosting:sites:create CONTEST_SITE_ID --project boilerfuel-hello-world
firebase target:apply hosting contest CONTEST_SITE_ID --project boilerfuel-hello-world
```

Skip the create command if the contest site already exists. The target command
writes `.firebaserc`; keep it with this repo once configured. `firebase.json`
deploys only the **contest** target and includes SPA routing and popup-compatible
Cross-Origin-Opener-Policy. Without a configured contest target, deployment fails
rather than falling back to the main app's site.

In Firebase Console → Hosting → the contest site, add `contest.u-plate.com` as a
custom domain. Follow Firebase's domain verification and DNS instructions;
replace the current GitHub Pages DNS mapping when switching hosting. Wait for
Firebase's HTTPS certificate to become active. `/__/auth/handler` must be served
by Firebase, not the React index page or a GitHub 404.

### 3. Google and Firebase Authentication

In Firebase Console → Authentication:

- Enable Google and Apple under Sign-in method.
- Add `contest.u-plate.com` under Settings → Authorized domains.
- Add `localhost` for local testing if it is not already present. Use localhost,
  not 127.0.0.1, since the backend's CORS allowlist permits localhost:5176.

In the Google Cloud project, find the **Web OAuth client used by Firebase Auth**.
Add this exact authorized redirect URI:

```text
https://contest.u-plate.com/__/auth/handler
```

Add `https://contest.u-plate.com` as an authorized JavaScript origin where
applicable. Keep existing app/Firebase origins and redirect URIs. Verify the
consent screen publishing status and allowed users if the client is in testing.

### 4. Apple Developer settings for the direct flow

Use the existing website Services ID **com.nrj.uplate.signin**. In Apple
Developer → Certificates, Identifiers & Profiles → Identifiers → Services IDs,
open that identifier, enable Sign in with Apple, and click Configure.

- Keep its association with the same primary App ID as UPlate's iOS app,
  under the same Apple developer team. Do not create a new Services ID for this
  change; preserving the existing identifier avoids splitting account identities.
- Keep `contest.u-plate.com` as an authorized website domain.
- **Add this exact Return URL: `https://contest.u-plate.com/`**, including the
  trailing slash. Apple's SDK uses `usePopup: true`, so authorization returns
  to the initiating page's JavaScript rather than a Firebase callback page.
  The registered Return URL is still required for Apple's client configuration.
- Keep `https://contest.u-plate.com/__/auth/handler` and any other existing
  return URLs while old deployed clients still use them.
- Save the configuration (Done → Continue → Save).

In Firebase Authentication → Apple, keep the Services ID
`com.nrj.uplate.signin`, existing Team ID, Key ID, and private key. No new private
key is needed for this frontend change. Keys remain in the console, never in
frontend files. The Apple ID token is exchanged for the same Firebase account,
so contest matching and the existing native Apple sign-in continue to use it.

The production build defaults to that Services ID and Return URL. Optional
`VITE_APPLE_SERVICES_ID` and `VITE_APPLE_REDIRECT_URI` overrides are documented
in `.env.example`; any override must also be registered with Apple and use the
appropriate Firebase provider configuration. For staging, register its HTTPS
Return URL on the same Services ID. Test successful Apple sign-in on a registered
HTTPS site; ordinary localhost is not an Apple web Return URL.

If sending contest reminders to hidden email addresses, keep the actual sender
registered with Apple's private email relay and configure email authentication.
The SDK integration does not change the reminder sender or relay setup.

### 5. App release, website build, and verification

Ship the `uplate_app` changes before accepting new UID-bound website entries:
contest completion and daily activity now send a Firebase token for real
accounts. Onboarding can also explicitly switch from a guest to a provider
account already created on the website without looping back into linking. Local
onboarding answers remain; cloud-data overwrites still require the existing
confirmation, and server-attributed guest contributions remain with the guest.

From `uplate_contest`:

```sh
npm ci
npm test
npm run build
npm run deploy
```

`npm run deploy` targets only `hosting:contest` in boilerfuel-hello-world.
No deployments or provider-console changes were performed during implementation.

Verify on physical devices: iPhone Safari and Android Chrome, plus desktop
Safari/Chrome. Cover Google, Apple Share My Email, Apple Hide My Email, first and
repeat sign-in, cancellation/back navigation, a blocked popup, and an Instagram
link opened in the external browser. Verify referral context survives Google
redirects and Apple popups and a repeat join doesn't change credit. Finally, complete onboarding
with the same provider account and check the participant becomes DownloadedApp.
Signing in with an unrelated Google account after Apple creates a different
identity unless the providers have been explicitly linked.

## Local and staging configuration

```sh
npm ci
npm run dev -- --port 5176
```

The dev build defaults to Firebase's original auth domain for localhost popup
sign-in. Real Google mobile redirect testing needs an HTTPS Firebase-hosted staging
site and a same-origin auth domain; localhost popups do not prove production
redirect reliability. `.env.example` documents optional `VITE_FIREBASE_AUTH_DOMAIN`
and `VITE_API_BASE_URL` overrides. Vite loads `.env.local` from this repo root.
For staging, set the staging site's auth domain and beta API, authorize its
callback in both providers, and deploy to a separate explicitly configured
hosting target. Do not point a production site at a separate auth domain and
expect browser storage restrictions to disappear.

## Sources

- [Firebase redirect best practices](https://firebase.google.com/docs/auth/web/redirect-best-practices)
- [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin)
- [Apple JavaScript/native web sign-in](https://developer.apple.com/videos/play/wwdc2022/10122/)
- [Firebase Apple sign-in](https://firebase.google.com/docs/auth/web/apple)
- [Apple web configuration](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/)
