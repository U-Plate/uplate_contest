# UPlate contest website

Students sign in with Google or Apple to enter a marketing contest, then install
UPlate and use the same provider account. Website entries are attached to the
verified Firebase UID; Apple Hide My Email works without asking for a second
email address. Referral signup uses the verified provider email too.

Desktop uses a popup opened directly from a button click. Mobile uses a redirect
and saves the contest, referral attribution, and referrer form answers in
sessionStorage before leaving. The returning page resumes the pending write once.
Popup blocking offers an explicit "Continue sign-in in this tab" action. Known
social-app browsers show instructions to open Safari/Chrome and a copy-link
button. Browser detection is a heuristic, not a guarantee that every embedded
browser can be recognized or escaped automatically.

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

### 4. Apple Developer settings

In Apple Developer → Certificates, Identifiers & Profiles:

- Use a Services ID enabled for Sign in with Apple for the website.
- Associate it with the **same primary App ID as UPlate's iOS app**, under the
  same Apple developer team, so website and native sign-in represent the same
  identity.
- Add `contest.u-plate.com` as a website domain.
- Add `https://contest.u-plate.com/__/auth/handler` as a return URL. Keep the
  existing Firebase handler URL too if other clients still use it.

In Firebase Authentication → Apple, confirm the corresponding Services ID, Team
ID, Key ID, and private key are configured. Enter the key through the console;
do not put it in website code, environment files, documentation, or git. If
sending contest reminder emails to relay addresses, register the actual email
sender/domain with Apple's private email relay and configure the required email
authentication. Register Firebase's sender too if using Firebase auth emails.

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
link opened in the external browser. Verify referral context survives the
redirect and a repeat join doesn't change credit. Finally, complete onboarding
with the same provider account and check the participant becomes DownloadedApp.
Signing in with an unrelated Google account after Apple creates a different
identity unless the providers have been explicitly linked.

## Local and staging configuration

```sh
npm ci
npm run dev -- --port 5176
```

The dev build defaults to Firebase's original auth domain for localhost popup
sign-in. Real mobile redirect testing needs an HTTPS Firebase-hosted staging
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
- [Firebase Apple sign-in](https://firebase.google.com/docs/auth/web/apple)
- [Apple web configuration](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/)
