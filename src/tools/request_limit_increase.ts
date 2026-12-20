import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (docs/limits.md#raising-a-limit). */
export const tool: Tool = {
  name: "request_limit_increase",
  access: "write",
  toolset: "billing",
  op: "POST /limits/increase-requests",
  description:
    "Ask for a higher rate limit (POST /limits/increase-requests): scope property or org is edge " +
    "requests per second, mgmt is management API requests per minute per credential; `requested` is the " +
    "value you need and `reason` says why. Answers 202 with the request (status open); an operator " +
    "decides it, and the answer shows in list_limit_increase_requests. Check get_limits with orgId first: " +
    "the effective limit may already be enough. Needs org.manage.",
  inputSchema: obj(
    {
      orgId: S.org,
      scope: { type: "string", enum: ["property", "org", "mgmt"] },
      requested: { type: "integer", minimum: 1, description: "The limit you need" },
      reason: { type: "string", minLength: 1, maxLength: 2000 },
    },
    ["scope", "requested", "reason"],
  ),
  run: (a, c) =>
    mgmt(c, `/limits/increase-requests?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json({
        orgId: orgOf(a, c),
        scope: str(a, "scope"),
        requested: Number(a.requested),
        reason: str(a, "reason"),
      }),
    }),
};
