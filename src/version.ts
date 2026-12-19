/**
 * The package version (kept equal to package.json). In its own file so tool files can read it
 * without importing server.ts.
 */
export const VERSION = "0.5.0";

/**
 * The API contract date (YYYY-MM-DD) this build was written against, sent as `API-Version` on every
 * call (DX-85). The server serves the current contract whatever this says; it refuses a date later
 * than its own, so it is only raised with the release that needs it. A date older than the server's
 * 24-month retention window is retired (400 version_retired), so apiVersionHeader() leaves the
 * header out then; an old build keeps working against the current contract. app/src/server/openapi/
 * api-version.test.ts checks it is not later than the app's API_VERSION.
 */
export const CONTRACT_DATE = "2026-12-19";

/** The `api-version` header for a call: the contract date while inside the 24-month window, else none. */
export const apiVersionHeader = (now = new Date()): Record<string, string> => {
  const floor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 24, now.getUTCDate()));
  return CONTRACT_DATE >= floor.toISOString().slice(0, 10) ? { "api-version": CONTRACT_DATE } : {};
};
