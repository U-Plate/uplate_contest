import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BrandHeader from "./BrandHeader.jsx";
import CardFooter from "./CardFooter.jsx";
import ContestSignInButtons from "./ContestSignInButtons.jsx";
import ActionButton from "./ActionButton.jsx";
import { useContestSignIn } from "../useContestSignIn.js";
import { api } from "../client";
import { getAppStoreLink } from "../appLinks.js";
import { isBetaCompetition } from "../apiEnvironment.js";

export default function CompetitionInviteCard() {
  const [params] = useSearchParams();
  const id = params.get("competitionId") || window.location.pathname.slice(import.meta.env.BASE_URL.length).split("/").filter(Boolean)[0] || "";
  const school = params.get("school") || "purdue";
  const beta = isBetaCompetition(import.meta.env.MODE, window.location);
  const [competition, setCompetition] = useState(null);
  const [error, setError] = useState("");
  const signIn = useContestSignIn("competition", `${beta ? "beta:" : ""}${school}:${id}`, async () => {
    const result = await api.postAuthenticated(`/deferredLinks/competitionCreate?${new URLSearchParams({ competitionID: id, school, src: params.get("src")?.match(/^[A-Za-z0-9_-]{1,48}$/)?.[0] || "" })}`, {});
    if (!result.status) throw new Error("Could not save invitation");
  });
  useEffect(() => {
    let active = true;
    setCompetition(null); setError("");
    if (!id) { setError("Open a competition invitation shared by a friend or your campus."); return; }
    api.get(`/${encodeURIComponent(school)}/competitions/publicInvite?competitionID=${encodeURIComponent(id)}`)
      .then(result => { if (active) setCompetition(result.competition); })
      .catch(() => { if (active) setError("This competition invitation is unavailable. Check the link and try again."); });
    return () => { active = false; };
  }, [id, school]);
  const closed = competition && (competition.endDate < Date.now() || competition.status === "cancelled");
  const shortDate = value => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return <article className="competition-page" aria-label="Campus competition invitation">
    <BrandHeader />
    {beta && <p className="contest-warning" role="status">Beta test · Use the beta UPlate build and the same sign-in account. Invitations are saved to beta.</p>}
    <section className="competition-content" aria-live="polite">
      {error ? <p className="contest-error" role="alert">{error}</p> : !competition ? <div className="spinner-wrap"><div className="spinner" /><p className="loading-label">Loading competition…</p></div> : signIn.completed ? <div className="competition-ready">
        <div className="competition-hero">
          <div className="competition-heading">
            <h1 className="competition-ready-title">Your invite is ready</h1>
            <p className="competition-subtitle">You’re one step away from your campus challenge.</p>
          </div>
          <div className="competition-ready-summary">
            {competition.logo && <img className="competition-logo" src={competition.logo} alt="" />}
            <div><h2>{competition.name}</h2><p>{shortDate(competition.startDate)} – {shortDate(competition.endDate)}</p></div>
          </div>
        </div>
        <section className="competition-ready-next" aria-labelledby="competition-ready-next-title">
          <h2 id="competition-ready-next-title">See you in UPlate</h2>
          <p className="competition-signin-copy">Open UPlate and sign in with the same account. We’ll help you set up tracking and join the competition.</p>
          <div className="actions"><ActionButton href={getAppStoreLink()} label="Join the Competition" variant="primary" external /></div>
        </section>
      </div> : <>
        <div className="competition-hero">
          <div className="competition-heading">
            <div className="competition-title-row">
              <h1>{competition.name}</h1>
              {competition.logo && <img className="competition-logo" src={competition.logo} alt="" />}
            </div>
            <p className="competition-subtitle">Campus-wide macro challenge</p>
          </div>
          {competition.prize && <div className="competition-prize">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="1.5" /><path d="M3 14h18M12 8v13M12 8H8.5a3 3 0 1 1 3-3L12 8Zm0 0h3.5a3 3 0 1 0-3-3L12 8Z" /></svg>
            <div><p>Prize</p><h2>{competition.prize}</h2></div>
          </div>}
        </div>
        <dl className="competition-facts">
          <div><dt>Starts</dt><dd>{shortDate(competition.startDate)}</dd></div>
          <div><dt>Ends</dt><dd>{shortDate(competition.endDate)}</dd></div>
          {Number.isFinite(competition.participantCount) && <div><dt>Players</dt><dd>{competition.participantCount}</dd></div>}
        </dl>
        {closed ? <p className="competition-closed">This competition has closed.</p> : <section className="competition-signin" aria-labelledby="competition-signin-title">
          <h2 id="competition-signin-title">Join your campus</h2>
          <p className="competition-signin-copy">Track your meals, hit your macro goals, and compete for the prize.</p>
          <p className="competition-account-note">Sign in with the account you’ll use in UPlate to save your invitation.</p>
          {signIn.error && <p className="contest-error" role="alert">{signIn.error}</p>}
          <ContestSignInButtons {...signIn} onSignIn={provider => signIn.signIn(provider)} onContinueInTab={signIn.continueInTab} onRetryApple={signIn.retryApple} />
        </section>}
      </>}
    </section><CardFooter />
  </article>;
}
