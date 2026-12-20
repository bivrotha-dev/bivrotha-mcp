import { call, mgmt, obj, opt, orgQuery, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_limits",
  access: "read",
  toolset: "billing",
  output: OUT.get_limits,
  description:
    "The edge's limits as it enforces them now (GET /v1/limits on the edge; public, needs no key): " +
    "body, batch and attribute caps, retention windows and rateLimits.buckets, the token buckets " +
    "with scope, keyedBy, ratePerSecond, burst and appliesTo. A 429 rate_limited names the bucket " +
    "that refused in `scope`; every edge answer carries RateLimit-Limit, -Remaining, -Reset and " +
    "-Policy for the tightest bucket. Counts are kept per edge replica. With orgId (and a token) the " +
    "answer also has `org`: the rate limits that org is held to (`effective`: its plan's or the " +
    "operator's override, with `override` and its reason) and `resources`, every resource-count " +
    "limit of its plan with current use (kind, used, limit; a null limit is unlimited). A create past " +
    "a limit answers 402 plan_limit_reached with resource, limit, used, plan and upgradeUrl.",
  inputSchema: obj({ orgId: S.org }),
  // public route: no key is sent, so the tool works before any credentials are set
  run: async (a, c) => {
    const edge = await call(c, `${c.edgeUrl}/v1/limits`, {});
    const orgId = opt(a, "orgId");
    if (!orgId) return edge;
    const doc = (await mgmt(c, `/limits?${orgQuery(orgId)}`)) as {
      plan?: unknown;
      effective?: unknown;
      resources?: unknown;
      rateLimit?: unknown;
    };
    const { effective, resources, rateLimit } = doc;
    return { ...(edge as object), org: { orgId, effective, resources, rateLimit } };
  },
};
