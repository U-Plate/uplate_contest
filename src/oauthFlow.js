const PENDING_KEY = "uplate:pending-sign-in";
const MAX_AGE = 30 * 60 * 1000;

export function isEmbeddedBrowser(userAgent = navigator.userAgent) {
  // A heuristic, not a guarantee. Keep the browser handoff available on errors too.
  return /Instagram|FBAN|FBAV|TikTok|Bytedance|\bwv\b|; wv\)/i.test(userAgent);
}

export function prefersRedirect(userAgent = navigator.userAgent, maxTouchPoints = typeof navigator === "undefined" ? 0 : navigator.maxTouchPoints || 0) {
  return /Android|iPhone|iPad|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

export function savePendingAction(storage, action, now = Date.now()) {
  const pending = { ...action, startedAt: now };
  storage.setItem(PENDING_KEY, JSON.stringify(pending));
  return pending;
}

export function readPendingAction(storage, now = Date.now()) {
  const raw = storage.getItem(PENDING_KEY);
  if (!raw) return null;
  try {
    const action = JSON.parse(raw);
    if (!["join", "refer", "competition"].includes(action.kind) ||
        !["google", "apple"].includes(action.provider) ||
        typeof action.contestId !== "string" ||
        !Number.isFinite(action.startedAt) ||
        now - action.startedAt > MAX_AGE || now < action.startedAt) {
      throw new Error("Invalid or expired sign-in");
    }
    if (action.kind === "refer" &&
        (typeof action.name !== "string" || !action.name.trim() ||
         typeof action.instagram !== "string" || !action.instagram.trim().replace(/^@/, ""))) {
      throw new Error("Missing referrer details");
    }
    return action;
  } catch {
    storage.removeItem(PENDING_KEY);
    return null;
  }
}

export function clearPendingAction(storage) {
  storage.removeItem(PENDING_KEY);
}

export function signInErrorMessage(error) {
  switch (error?.code) {
    case "apple/popup-blocked":
      return "Allow popups for this website and try Apple sign-in again, or open this link in Safari or Chrome.";
    case "apple/sdk-unavailable":
    case "apple/not-ready":
      return "Apple sign-in couldn't load. Check your connection and retry Apple sign-in.";
    case "apple/secure-context-required":
    case "apple/configuration-error":
      return "Apple sign-in isn't configured for this website yet. Please try again later.";
    case "apple/invalid-response":
      return "Apple sign-in couldn't be verified. Please try again.";
    case "auth/popup-blocked":
      return "The sign-in window was blocked. Try continuing in this tab.";
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed":
    case "auth/invalid-oauth-client-id":
      return "Sign-in is not configured for this website yet. Please try again later.";
    case "contest/account-conflict":
    case "auth/account-exists-with-different-credential":
      return "Use the sign-in method you originally used for UPlate. You can link another method from your account.";
    case "auth/network-request-failed":
      return "Check your connection and try again.";
    default:
      return "We couldn't finish signing in or saving your entry. Try again, or open this link in Safari or Chrome.";
  }
}

// One server write per returned sign-in, including React StrictMode resumes.
// Failed writes are removed so a later retry is allowed.
export function createSubmitOnce() {
  const submissions = new Map();
  return function submitOnce(action, user, submit) {
    const key = `${action.kind}:${action.contestId}:${action.startedAt}:${user.uid}`;
    if (!submissions.has(key)) {
      const promise = Promise.resolve().then(() => submit(action, user)).catch((error) => {
        submissions.delete(key);
        throw error;
      });
      submissions.set(key, promise);
    }
    return submissions.get(key);
  };
}
