import test from "node:test";
import assert from "node:assert/strict";
import { resolveApiBase } from "../src/apiEnvironment.js";

const location = search => ({ hostname: "app.u-plate.com", search });
test("competition beta links override a production build configuration", () => {
  assert.equal(resolveApiBase("app-competition", location("?school=purdue&env=beta"), "https://boilerbites.com"), "https://beta.boilerbites.com");
});
test("ordinary competition links keep the configured or production API", () => {
  assert.equal(resolveApiBase("app-competition", location("")), "https://boilerbites.com");
  assert.equal(resolveApiBase("competition", location(""), "https://beta.boilerbites.com"), "https://beta.boilerbites.com");
});
test("contest links and arbitrary environment values cannot switch the API", () => {
  assert.equal(resolveApiBase("app-contest", location("?env=beta")), "https://boilerbites.com");
  assert.equal(resolveApiBase("app-competition", location("?env=https://example.com")), "https://boilerbites.com");
});
