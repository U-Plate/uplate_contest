import { initializeApp } from "firebase/app";
import {
  GoogleAuthProvider, OAuthProvider, getAuth, getRedirectResult,
  signInWithPopup, signInWithRedirect,
} from "firebase/auth";
import { clearPendingAction, prefersRedirect, savePendingAction } from "./oauthFlow.js";

// Public Firebase web configuration, shared with the phone app. Production
// requires Firebase Hosting (or a transparent auth proxy) on the auth domain.
const app = initializeApp({
  apiKey: "AIzaSyBORO-XZs8U2pdgto89y5nUoCy0vY3R9-U",
  appId: "1:29513962283:web:b9184d26d086511bea2b6e",
  messagingSenderId: "29513962283",
  projectId: "boilerfuel-hello-world",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    (import.meta.env.DEV ? "boilerfuel-hello-world.firebaseapp.com" : "contest.u-plate.com"),
  storageBucket: "boilerfuel-hello-world.firebasestorage.app",
});
export const auth = getAuth(app);

function providerFor(name) {
  if (name === "google") return new GoogleAuthProvider();
  if (name === "apple") {
    const provider = new OAuthProvider("apple.com");
    provider.addScope("email");
    provider.addScope("name");
    return provider;
  }
  throw new Error("Unsupported sign-in provider");
}

let redirectResult;
export function finishRedirectSignIn() {
  // React StrictMode must not consume the redirect response twice.
  return redirectResult ??= getRedirectResult(auth).then((result) => result?.user ?? null);
}

export async function startSignIn(action, forceRedirect = false) {
  const provider = providerFor(action.provider);
  savePendingAction(sessionStorage, action);
  try {
    if (forceRedirect || prefersRedirect()) {
      await signInWithRedirect(auth, provider);
      return null; // The operation resumes after the browser returns.
    }
    // Start the popup directly from the click, before awaiting anything else.
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    clearPendingAction(sessionStorage);
    throw error;
  }
}
