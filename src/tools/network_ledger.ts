import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network.md#ledger). */
export const tool: Tool = {
  name: "network_ledger",
  access: "read",
  toolset: "config",
  op: "GET /network/ledger",
  description:
    "What crossed from the org's properties to the network, per UTC day and property: the people who contributed, the interests written per taxonomy node (people are null under 10) and the events held back, counted by the gate that held them (mode, consent, gpc, blockedEvent, cap and the rest). `from` and `to` are inclusive UTC dates (YYYY-MM-DD, today, yesterday; default the last 7 days, at most 92).",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", description: "First UTC day, inclusive" },
      to: { type: "string", description: "Last UTC day, inclusive (default today)" },
      propertyId: S.property,
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/network/ledger?${orgQuery(orgOf(a, c), {
        from: opt(a, "from"),
        to: opt(a, "to"),
        propertyId: opt(a, "propertyId"),
      })}`,
    ),
};
