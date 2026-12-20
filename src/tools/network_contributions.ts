import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network.md#what-the-network-holds). */
export const tool: Tool = {
  name: "network_contributions",
  access: "read",
  toolset: "config",
  op: "GET /network/contributions",
  description:
    "What the org has put in the network view of one person: each interest (taxonomy node) with its weight, when, the event that wrote it and the purposes it was processed under, and whether the lookalike pool holds a row. Only the org's own signals. Per-person data: every call is written to the data log. `subject` is any identifier the profile API takes.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: { type: "string", description: "The person's identifier" },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(c, `/network/contributions?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`),
};
