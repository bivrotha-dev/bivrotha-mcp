import { VERSION } from "../version.ts";
import { issuesFor } from "./_known_issues.ts";
import { type Check, doctor, obj, opt, S } from "./_lib.ts";
import type { Args, Config, Tool } from "./_types.ts";
import { readinessOf } from "./get_readiness.ts";

/** The readiness steps as doctor checks; an open step warns, and nothing readable skips. */
async function readinessChecks(a: Args, c: Config): Promise<Check[]> {
  if (!c.token || !(opt(a, "propertyId") ?? c.propertyId)) return [];
  try {
    const r = await readinessOf(a, c);
    return r.steps.map((s) => ({
      name: `readiness:${s.id}`,
      status: s.ok === true ? "ok" : s.manual ? "skip" : "warn",
      detail: s.ok === true ? s.detail : `${s.detail} Fix: ${s.fixUrl}`,
    }));
  } catch (e) {
    return [{ name: "readiness", status: "skip", detail: `not readable: ${(e as Error).message}` }];
  }
}

/** Group: orientation. */
export const tool: Tool = {
  name: "doctor",
  access: "read",
  description:
    "Checks the whole setup and says what is wrong: token, org, property and domains, server keys, clock skew, and (with an edge key) a test event round trip and a profile read-back. Sends one test event to the edge unless roundTrip is false. With a property (propertyId or BIVROTHA_PROPERTY_ID) it ends with the readiness steps (readiness:<id>, a warn while open, with the dashboard page that fixes it). knownIssues lists the open known issues that affect this server version or the area of a failed check, each with its workaround.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, roundTrip: { type: "boolean" } }),
  run: async (a, c) => {
    const base = (await doctor(a, c)) as { ok: boolean; checks: Check[] };
    const report = { ...base, checks: [...base.checks, ...(await readinessChecks(a, c))] };
    const failed = report.checks.filter((k) => k.status === "fail").map((k) => k.name);
    try {
      const pkg = { name: "@bivrotha/mcp", version: VERSION };
      return { ...report, knownIssues: await issuesFor(c, pkg, failed) };
    } catch (e) {
      // the list is public and optional: an old server or no network never fails doctor
      return { ...report, knownIssues: null, knownIssuesError: (e as Error).message };
    }
  },
};
