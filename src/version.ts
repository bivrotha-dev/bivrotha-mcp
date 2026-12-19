/**
 * The package version (kept equal to package.json). In its own file so tool files can read it
 * without importing server.ts.
 */
export const VERSION = "0.5.0";

/**
 * The API contract date (YYYY-MM-DD) this build was written against, sent as `API-Version` on every
 * call (DX-85). The server serves the current contract whatever this says; it refuses a date later
 * than its own, so it is only raised with the release that needs it. app/src/server/openapi/
 * api-version.test.ts checks it is not later than the app's API_VERSION.
 */
export const CONTRACT_DATE = "2026-12-19";
