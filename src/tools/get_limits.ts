import { call, obj } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_limits",
  access: "read",
  description:
    "The edge's limits as it enforces them now (GET /v1/limits on the edge; public, needs no key): " +
    "body, batch and attribute caps, retention windows and rateLimits.buckets, the token buckets " +
    "with scope, keyedBy, ratePerSecond, burst and appliesTo. A 429 rate_limited names the bucket " +
    "that refused in `scope`; every edge answer carries RateLimit-Limit, -Remaining, -Reset and " +
    "-Policy for the tightest bucket. Counts are kept per edge replica.",
  inputSchema: obj({}),
  // public route: no key is sent, so the tool works before any credentials are set
  run: (_a, c) => call(c, `${c.edgeUrl}/v1/limits`, {}),
};
