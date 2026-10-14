# Campus competition invitations

The competition site reuses this repository's contest CSS, branding, buttons,
Firebase identity, Google redirect recovery, and Apple popup implementation.

- Build: `npm run build:competition` (writes `dist-competition`).
- Preview: `npm run dev -- --mode competition`.
- Link: `https://competition.u-plate.com/:competitionId?school=purdue`.
  `/?competitionId=:id&school=:school` also works.
- Backend preview: `GET /:school/competitions/publicInvite?competitionID=:id`.
- Save: authenticated `POST /deferredLinks/competitionCreate?competitionID=:id&school=:school`.
  This records an invitation; enrollment happens explicitly inside the app.

Before release, create the `uplate-competition` Firebase Hosting site in project
`boilerfuel-hello-world`, connect `competition.u-plate.com`, add this domain to
Firebase Authentication's authorized domains, and register
`https://competition.u-plate.com/` with the existing Apple Services ID. If the
project uses environment overrides, set the competition build's
`VITE_FIREBASE_AUTH_DOMAIN` and `VITE_APPLE_REDIRECT_URI` to this domain.
The `competition` hosting target is included in firebase.json and .firebaserc.
Deploy the backend and the app changes together with the website. Deployment
has not been run by this task.
