import { useEffect, useState } from "react";
import { useWebHaptics } from "web-haptics/react";
import { useContests } from "../ContestsContext";
import { useContestIdParam } from "../useContestIdParam.js";
import { firstName } from "../referrerName.js";
import { getAppStoreLink } from "../appLinks.js";
import ActionButton from "./ActionButton.jsx";
import BrandHeader from "./BrandHeader.jsx";
import CardFooter from "./CardFooter.jsx";
import { DownloadIcon } from "./Icons.jsx";
import ContestSignInButtons from "./ContestSignInButtons.jsx";
import { useContestSignIn } from "../useContestSignIn.js";
import { readPendingAction } from "../oauthFlow.js";

function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ReferrerCard() {
  const contestId = useContestIdParam();
  const { createReferrer, getContestById } = useContests();
  const { trigger } = useWebHaptics();

  const [contest, setContest] = useState(null);
  const [contestLoaded, setContestLoaded] = useState(false);
  const draft = readPendingAction(sessionStorage);
  const currentDraft = draft?.kind === "refer" && draft?.contestId === contestId ? draft : null;
  const [name, setName] = useState(currentDraft?.name || "");
  const [instagram, setInstagram] = useState(currentDraft?.instagram || "");
  const [error, setError] = useState(null);
  const [copyState, setCopyState] = useState("idle");

  useEffect(() => {
    if (!contestId) return;
    let mounted = true;
    setContest(null);
    setContestLoaded(false);

    getContestById(contestId)
      .then((data) => {
        if (mounted) {
          setContest(data);
          setContestLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) setContestLoaded(true);
      });

    return () => {
      mounted = false;
    };
    // Only refetch when the contest changes
  }, [contestId]);

  const signIn = useContestSignIn("refer", contestId, async (action) => {
    const handle = action.instagram.trim().replace(/^@/, "");
    const email = await createReferrer(action.contestId, action.name.trim(), handle);
    trigger("medium");
    const params = new URLSearchParams({
      contestId: action.contestId,
      referredBy: email,
      ref: firstName(action.name),
    });
    return `${window.location.origin}${import.meta.env.BASE_URL}?${params}`;
  });
  const submitting = signIn.busy;
  const referralLink = signIn.completed?.result;

  function handleSubmit(provider) {
    setError(null);
    if (!name.trim() || !instagram.trim().replace(/^@/, "")) {
      setError("Please enter your name and Instagram handle.");
      return;
    }
    signIn.signIn(provider, { name, instagram });
  }

  async function handleCopy() {
    trigger("light");
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopyState("copied");
      setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("error");
    }
  }

  if (!contestId) return null;

  const isReferral = contest?.type === "referral";

  return (
    <article className="card directory-card" aria-labelledby="referrer-title">
      <BrandHeader />
      <section className="contest-tile" aria-live="polite">
        {!contestLoaded ? (
          <div className="spinner-wrap" aria-hidden="true">
            <div className="spinner" role="img" aria-label="Loading" />
            <p className="loading-label">Loading contest…</p>
          </div>
        ) : !referralLink ? (
          <>
            <h2 className="contest-title" id="referrer-title">
              {isReferral ? contest.title : "Become a referrer"}
            </h2>
            <p className="contest-desc">
              {isReferral
                ? contest.description
                : "Sign up to get your own shareable referral link for this contest."}
            </p>
            {contest && (
              <p className="contest-dates">
                {formatDate(contest.startDate)} – {formatDate(contest.endDate)}
              </p>
            )}
            {isReferral && (
              <p className="contest-warning">
                Sign up below to get your own shareable referral link.
              </p>
            )}
            <input
              type="text"
              aria-label="Your name"
              autoComplete="name"
              className="contest-input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onClick={() => trigger("light")}
              disabled={submitting}
            />
            <input
              type="text"
              className="contest-input"
              aria-label="Instagram handle"
              placeholder="Instagram handle"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              onClick={() => trigger("light")}
              disabled={submitting}
            />
            {(error || signIn.error) && (
              <p className="contest-error" role="alert">
                {error || signIn.error}
              </p>
            )}
            <p className="contest-warning">Sign in to create your referral link.</p>
            <ContestSignInButtons
              busy={submitting}
              onSignIn={handleSubmit}
              popupBlocked={signIn.popupBlocked}
              onContinueInTab={signIn.continueInTab}
              appleStatus={signIn.appleStatus}
              onRetryApple={signIn.retryApple}
              disabled={!contest?.id}
            />
          </>
        ) : (
          <>
            <h2 className="contest-title">You're in!</h2>
            <p className="contest-desc">
              Share this link — anyone who joins through it will be credited to
              you.
            </p>
            {contest && (
              <p className="contest-dates">
                {formatDate(contest.startDate)} – {formatDate(contest.endDate)}
              </p>
            )}
            <div className="referral-link-box">
              <span className="referral-link-text">{referralLink}</span>
            </div>
            <button className="contest-button" onClick={handleCopy}>
              {copyState === "copied"
                ? "Copied!"
                : copyState === "error"
                  ? "Copy failed — copy manually"
                  : "Copy link"}
            </button>
          </>
        )}
      </section>

      {signIn.completed && (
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

      <CardFooter />
    </article>
  );
}
