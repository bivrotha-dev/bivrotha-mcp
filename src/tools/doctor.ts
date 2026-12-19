import { VERSION } from "../version.ts";
import { deprecationCheck } from "./_deprecations.ts";
import { issuesFor } from "./_known_issues.ts";
import { type Check, doctor, obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "doctor",
  access: "read",
  description:
    "Checks the whole setup and says what is wrong: token, org, property and domains, server keys, clock skew, and (with an edge key) a test event round trip and a profile read-back. It lists the deprecated routes, parameters, fields and event names the org still uses, and fails when one goes in under 30 days. Sends one test event to the edge unless roundTrip is false. knownIssues lists the open known issues that affect this server version or the area of a failed check, each with its workaround.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, roundTrip: { type: "boolean" } }),
  run: async (a, c) => {
    const report = (await doctor(a, c)) as { ok: boolean; checks: Check[] };
    // DX-54: the deprecated things the org still uses, once the checks above found the org
    const org = report.checks.find((k) => k.name === "org" && k.status === "ok");
    if (c.token && org) {
      const dep = await deprecationCheck(c, org.detail);
      report.checks.push(dep);
      if (dep.status === "fail") report.ok = false;
    }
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
