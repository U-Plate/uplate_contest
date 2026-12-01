// Beta is an explicit, competition-page-only opt-in. Never accept arbitrary
// API hosts from a URL: authenticated requests carry Firebase bearer tokens.
export function isBetaCompetition(mode, location) {
  const competitionPage = mode === "competition" || mode === "app-competition" ||
    location.hostname === "competition.u-plate.com";
  return competitionPage && new URLSearchParams(location.search).get("env") === "beta";
}

export function resolveApiBase(mode, location, configuredBase, testLocal = false) {
  if (isBetaCompetition(mode, location)) return "https://beta.boilerbites.com";
  return configuredBase || (testLocal ? "http://localhost:8787" : "https://boilerbites.com");
}
