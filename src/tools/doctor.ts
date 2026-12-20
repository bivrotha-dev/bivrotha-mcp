import { VERSION } from "../version.ts";
import { deprecationCheck } from "./_deprecations.ts";
import { issuesFor } from "./_known_issues.ts";
import { type Check, doctor, edge, obj, opt, S, summarize } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import { profileLimitsCheck } from "./_profile_limits.ts";
import { sdkVersionCheck } from "./_sdk_versions.ts";
import type { Args, Config, Tool } from "./_types.ts";
import { readinessOf } from "./get_readiness.ts";

type Whoami = {
  keyId?: string | null;
  keyType?: string;
  scopes?: string[];
  environment?: string;
  testMode?: boolean;
  plan?: string;
  quota?: Record<string, { blocked?: boolean; since?: string | null }>;
  serverTime?: string;
};

/** The edge's own view of the key (GET /v1/whoami, OP-71) as one doctor check, with the object itself. */
export async function whoamiCheck(c: Config) {
  try {
    const w = (await edge(c, "/v1/whoami")) as Whoami;
    const blocked = Object.entries(w.quota ?? {}).filter(([, q]) => q.blocked);
    const skewMs = w.serverTime ? Date.now() - Date.parse(w.serverTime) : Number.NaN;
    const parts = [
      w.keyId ? `key ${w.keyId} (${w.keyType})` : `${w.keyType ?? "key"} without a key id`,
      `scopes ${w.scopes?.length ? w.scopes.join(" ") : "none listed"}`,
      `${w.environment ?? "env ?"}${w.testMode ? " (test mode)" : ""}`,
      w.plan ? `plan ${w.plan}` : "",
      blocked.length
        ? `blocked: ${blocked.map(([m, q]) => `${m}${q.since ? ` since ${q.since}` : ""}`).join(", ")}`
        : "no meter blocked",
      Number.isNaN(skewMs) ? "" : `clock ${Math.round(skewMs / 1000)}s from the edge`,
    ].filter(Boolean);
    const check: Check = {
      name: "edge.key",
      status: blocked.length ? "warn" : "ok",
      detail: parts.join(", "),
    };
    return { check, whoami: w };
  } catch (e) {
    // an edge from before whoami answers 404: the send below is the key check there
    if (/^HTTP 404\b/.test((e as Error).message)) return null;
    return { check: { name: "edge.key", status: "fail", detail: (e as Error).message } as Check };
  }
}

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
  toolset: "core",
  output: OUT.doctor,
  description:
    "Checks the whole setup and says what is wrong: token, org, property and domains, server keys, clock skew, and (with an edge key) what the edge itself says about the key (id, scopes, environment, test mode, plan, blocked meters, clock; also returned as whoami), a test event round trip and a profile read-back. With a property (propertyId or BIVROTHA_PROPERTY_ID) it ends with the readiness steps (readiness:<id>, a warn while open, with the dashboard page that fixes it). It lists the SDK versions that sent events in the last day against the version guidance (warns below the recommended version, fails below the minimum supported or when disabled). It lists the subjects at a profile limit (profile.limits: the count, per limit, and the newest; a warn). It lists the deprecated routes, parameters, fields and event names the org still uses, and fails when one goes in under 30 days. Sends one test event to the edge unless roundTrip is false. knownIssues lists the open known issues that affect this server version or the area of a failed check, each with its workaround.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, roundTrip: { type: "boolean" } }),
  run: async (a, c) => {
    const base = (await doctor(a, c)) as { ok: boolean; checks: Check[] };
    // OP-71: ask the edge about the key first; it sends and meters nothing, so it runs with roundTrip false too.
    const key = c.apiKey && c.propertyId ? await whoamiCheck(c) : null;
    let report: { ok: boolean; checks: Check[]; whoami?: Whoami } = base;
    if (key) {
      const at = base.checks.findIndex((k) => k.name.startsWith("edge"));
      const checks = [...base.checks];
      checks.splice(at < 0 ? checks.length : at, 0, key.check);
      report = { ...summarize(checks), ...("whoami" in key ? { whoami: key.whoami } : {}) };
    }
    // DX-54: the deprecated things the org still uses, once the checks above found the org
    const org = report.checks.find((k) => k.name === "org" && k.status === "ok");
    if (c.token && org) {
      const dep = await deprecationCheck(c, org.detail);
      report.checks.push(dep);
      if (dep.status === "fail") report.ok = false;
      // DX-56: the SDK versions in the field against the guidance
      const pid = typeof a.propertyId === "string" ? a.propertyId : undefined;
      const sv = await sdkVersionCheck(c, org.detail, pid);
      report.checks.push(sv);
      if (sv.status === "fail") report.ok = false;
      // PF-112: the subjects at a profile limit
      report.checks.push(await profileLimitsCheck(a, c, org.detail));
    }
    report.checks.push(...(await readinessChecks(a, c)));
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
