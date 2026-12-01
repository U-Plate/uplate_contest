# Campus competition invitations

The competition site reuses this repository's contest CSS, branding, buttons,
Firebase identity, Google redirect recovery, and Apple popup implementation.

- App-hosted build: `npm run build:app` (writes both pages into `dist-app`).
  The app hosting script copies these into its release.
- Preview: `npm run dev -- --mode competition`.
- Link: `https://app.u-plate.com/competition/:competitionId?school=purdue`.
- Beta test link: append `&env=beta`. This selects `beta.boilerbites.com` for
  both preview and authenticated invitation creation, using the same Firebase
  identity. Google redirect sign-in returns to the original URL, including the
  beta query. Sign-in recovery keys include the environment to avoid cross-environment
  submissions. The page labels beta mode and hides the production App Store
  download button; install a native build released with `--beta` instead.
  The Open UPlate link preserves the query but does not switch the native API;
  the installed build must already use beta. Links without the flag keep production.
  `/?competitionId=:id&school=:school` also works.
- Backend preview: `GET /:school/competitions/publicInvite?competitionID=:id`.
- Save: authenticated `POST /deferredLinks/competitionCreate?competitionID=:id&school=:school`.
  This records an invitation; enrollment happens explicitly inside the app.

Before release, authorize `app.u-plate.com` in Firebase Authentication and register
`https://app.u-plate.com/competition/` and `https://app.u-plate.com/contest/`
as return URLs for the existing Apple Services ID. Environment overrides must
use the app domain and the matching path.

Deploy the app Hosting release first using `uplate_app/scripts/deploy_web.sh`.
Then deploy this repository's `contest` and `competition` Hosting targets;
they redirect the old hosts to the app domain while preserving the path/query.
Keep both old custom domains connected for existing shared links. New shares
use the app domain directly. Release the native app routing changes too.
No backend change is required for this hosting migration. Deployment has not
been run by this task.
