import { test } from "node:test";
import assert from "node:assert/strict";
import { isEmbeddedBrowser, prefersRedirect, savePendingAction, readPendingAction, signInErrorMessage, createSubmitOnce } from "../src/oauthFlow.js";

function storage() {
  const values = new Map();
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) };
}

test("Google prefers redirect on mobile and popup on ordinary desktop", () => {
  assert.equal(prefersRedirect("Mozilla iPhone Safari"), true);
  assert.equal(prefersRedirect("Mozilla Android Chrome"), true);
  assert.equal(prefersRedirect("Mozilla Macintosh Chrome", 0), false);
  assert.equal(prefersRedirect("Mozilla Macintosh Safari", 5), true);
});
test("social-app browsers are offered a browser handoff", () => {
  for (const ua of ["Instagram", "FBAN/FBIOS", "Android; wv)", "BytedanceWebview"]) assert.equal(isEmbeddedBrowser(ua), true);
  assert.equal(isEmbeddedBrowser("Mozilla iPhone Safari"), false);
});
test("a redirect preserves referral attribution and referrer form answers", () => {
  const saved = storage();
  const action = { kind: "refer", provider: "apple", contestId: "3", referredBy: "relay@privaterelay.appleid.com", name: "Nate", instagram: "@nate" };
  savePendingAction(saved, action, 100);
  assert.deepEqual(readPendingAction(saved, 200), { ...action, startedAt: 100 });
});
test("expired or damaged actions never silently join a contest", () => {
  const saved = storage();
  savePendingAction(saved, { kind: "join", provider: "google", contestId: "3" }, 100);
  assert.equal(readPendingAction(saved, 100 + 31 * 60 * 1000), null);
  saved.setItem("uplate:pending-sign-in", "not-json");
  assert.equal(readPendingAction(saved), null);
});
test("a popup block offers a redirect, and account collisions explain the original method", () => {
  assert.match(signInErrorMessage({ code: "auth/popup-blocked" }), /this tab/);
  assert.match(signInErrorMessage({ code: "auth/account-exists-with-different-credential" }), /originally/);
});

test("simultaneous redirect resumes make one write, and a failed write can retry", async () => {
  const submitOnce = createSubmitOnce();
  const action = { kind: "join", contestId: "3", startedAt: 100 };
  const user = { uid: "account" };
  let calls = 0;
  const submit = async () => { calls++; return "saved"; };
  assert.deepEqual(await Promise.all([submitOnce(action, user, submit), submitOnce(action, user, submit)]), ["saved", "saved"]);
  assert.equal(calls, 1);
  const failedAction = { ...action, startedAt: 200 };
  await assert.rejects(submitOnce(failedAction, user, async () => { throw new Error("offline"); }));
  assert.equal(await submitOnce(failedAction, user, submit), "saved");
  assert.equal(calls, 2);
});

// Competition invitations must survive the same mobile OAuth redirect as contests.
test("competition redirect preserves campus and competition identity", () => {
  const values = new Map();
  const storage = { setItem: (k, v) => values.set(k, v), getItem: k => values.get(k), removeItem: k => values.delete(k) };
  savePendingAction(storage, { kind: "competition", contestId: "purdue:campus-id", provider: "google" }, 1000);
  assert.equal(readPendingAction(storage, 1001).contestId, "purdue:campus-id");
});
