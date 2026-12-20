import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network.md#what-you-received). */
export const tool: Tool = {
  name: "network_received",
  access: "read",
  toolset: "config",
  op: "GET /network/received",
  description:
    "What the org received from the network over the last `days` (1 to 90, default 30): how many profiles hold an interest only the network backs, how many first sessions arrived with one before their first event, the profiles per taxonomy branch (null under 50 profiles), and how many values a read left out because of the org's own allow or block lists, or because another member blocks the org. `propertyId` narrows the first-session and dropped counts to one property.",
  inputSchema: obj(
    {
      orgId: S.org,
      days: {
        type: "integer",
        minimum: 1,
        maximum: 90,
        description: "Window in days (default 30)",
      },
      propertyId: S.property,
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/network/received?${orgQuery(orgOf(a, c), {
        days: typeof a.days === "number" ? String(a.days) : undefined,
        propertyId: opt(a, "propertyId"),
      })}`,
    ),
};
