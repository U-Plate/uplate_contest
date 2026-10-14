import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useWebHaptics } from "web-haptics/react";
import { useContests } from "../ContestsContext";
import ActionButton from "./ActionButton.jsx";
import ReferralPitch from "./ReferralPitch.jsx";
import { CheckIcon, DownloadIcon } from "./Icons.jsx";
import { firstName } from "../referrerName.js";
import { getAppStoreLink } from "../appLinks.js";

import ContestSignInButtons from "./ContestSignInButtons.jsx";
import { useContestSignIn } from "../useContestSignIn.js";

export default function ContestTile({ contestId, onLoaded }) {
  const [contest, setContest] = useState(null);
  const { getContestById, joinContest } = useContests();
  const { trigger } = useWebHaptics();
  const [searchParams] = useSearchParams();
  const referredBy = searchParams.get("referredBy") || undefined;
  const referrerName = firstName(searchParams.get("ref"));
  const signIn = useContestSignIn("join", contestId, async (action) => {
    await joinContest(action.contestId, action.referredBy);
    trigger("medium");
  });
  useEffect(() => {
    let mounted = true;
    setContest(null);

    // Simulate a fetch for contest data
    getContestById(contestId)
      .then((data) => {
        if (mounted) {
          setContest(data);
          onLoaded?.();
        }
      })
      .catch(() => {
        if (mounted) {
          setContest({ title: "Contest Not Found", description: "" });
          onLoaded?.();
        }
      });

    return () => {
      mounted = false;
    };
    // Intentionally only depend on contestId so a parent re-render doesn't restart the timer
  }, [contestId]);

  const isReferral = contest?.type === "referral";

  // Always render a tile — show a spinner while loading.
  return (
    <section
      className={`contest-tile${isReferral ? " contest-tile--pitch" : ""}`}
      aria-live="polite"
    >
      {!contest ? (
        <div className="spinner-wrap" aria-hidden="true">
          <div className="spinner" role="img" aria-label="Loading" />
          <p className="loading-label">Loading contest…</p>
        </div>
      ) : signIn.completed ? (
        <div className="join-success">
          <span className="join-success__mark" aria-hidden="true">
            <CheckIcon />
          </span>
          <h2 className="join-success__title">You're in!</h2>
          <p className="join-success__message">
            Download the UPlate app and sign in with the same account to finish joining.
          </p>
          <div className="actions join-success__action">
            <ActionButton
              href={getAppStoreLink()}
              label="Download the UPlate app"
              icon={DownloadIcon}
              variant="primary"
              external
            />
          </div>
        </div>
      ) : (
        <>
          {isReferral ? (
            <ReferralPitch referrerName={referrerName} />
          ) : (
            <>
              <h2 className="contest-title">{contest.title}</h2>
              <p className="contest-desc">{contest.description}</p>
            </>
          )}
          {signIn.error && (
            <p className="contest-error" role="alert">
              {signIn.error}
            </p>
          )}
          <p className="contest-warning">
            Sign in with the account you'll use in the UPlate app. Apple Hide My Email works too.
          </p>
          <ContestSignInButtons
            busy={signIn.busy}
            onSignIn={(provider) => signIn.signIn(provider, { referredBy })}
            popupBlocked={signIn.popupBlocked}
            onContinueInTab={signIn.continueInTab}
            appleStatus={signIn.appleStatus}
            onRetryApple={signIn.retryApple}
            disabled={!contest.id}
          />
          {!isReferral && (
            <div className="actions">
              <ActionButton
                href={getAppStoreLink()}
                label="Get the UPlate app"
                icon={DownloadIcon}
                variant="secondary"
                external
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
