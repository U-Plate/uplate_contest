import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BrandHeader from "./BrandHeader.jsx";
import CardFooter from "./CardFooter.jsx";
import ContestSignInButtons from "./ContestSignInButtons.jsx";
import ActionButton from "./ActionButton.jsx";
import { CheckIcon, DownloadIcon } from "./Icons.jsx";
import { useContestSignIn } from "../useContestSignIn.js";
import { api } from "../client";
import { getAppStoreLink } from "../appLinks.js";

export default function CompetitionInviteCard() {
  const [params] = useSearchParams();
  const id = params.get("competitionId") || window.location.pathname.split("/").filter(Boolean)[0] || "";
  const school = params.get("school") || "purdue";
  const [competition, setCompetition] = useState(null);
  const [error, setError] = useState("");
  const signIn = useContestSignIn("competition", `${school}:${id}`, async () => {
    const result = await api.postAuthenticated(`/deferredLinks/competitionCreate?${new URLSearchParams({ competitionID: id, school })}`, {});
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
  return <article className="card directory-card" aria-label="Campus competition invitation">
    <BrandHeader />
    <div className="contest-slot"><section className="contest-tile" aria-live="polite">
      {error ? <p className="contest-error" role="alert">{error}</p> : !competition ? <div className="spinner-wrap"><div className="spinner" /><p className="loading-label">Loading competition…</p></div> : signIn.completed ? <div className="join-success">
        <span className="join-success__mark"><CheckIcon /></span>
        <h2 className="join-success__title">Your invite is ready</h2>
        <p className="join-success__message">Open UPlate and sign in with the same account. We'll help you set up tracking and join {competition.name}.</p>
        <div className="actions join-success__action"><ActionButton href={`https://app.u-plate.com/app/competition/${encodeURIComponent(id)}`} label="Open UPlate" icon={CheckIcon} variant="primary" /><ActionButton href={getAppStoreLink()} label="Get the UPlate app" icon={DownloadIcon} external /></div>
      </div> : <>
        <p className="contest-warning">You're invited · Campus competition</p>
        <h2 className="contest-title">{competition.name}</h2>
        {competition.logo && <img src={competition.logo} alt="" style={{ width: 96, height: 96, objectFit: "contain", margin: "16px auto" }} />}
        {competition.prize && <p className="contest-desc">Prize: {competition.prize}</p>}
        <p className="contest-desc">Track your meals, hit your macro goals, and compete with your campus.</p>
        <p className="contest-warning">{new Date(competition.startDate).toLocaleDateString()} – {new Date(competition.endDate).toLocaleDateString()}</p>
        {closed ? <p className="contest-warning">This competition has closed.</p> : <>
          <p className="contest-warning">Sign in with the account you'll use in the UPlate app to save your invitation.</p>
          {signIn.error && <p className="contest-error" role="alert">{signIn.error}</p>}
          <ContestSignInButtons {...signIn} onSignIn={provider => signIn.signIn(provider)} onContinueInTab={signIn.continueInTab} onRetryApple={signIn.retryApple} />
        </>}
      </>}
    </section></div><CardFooter />
  </article>;
}
