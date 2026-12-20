import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network-rules.md). Signing is a legal act for the org's owner, so there is no tool for it. */
export const tool: Tool = {
  name: "network_agreement_status",
  access: "read",
  toolset: "config",
  op: "GET /legal/network-agreement",
  description:
    "Whether the org signed the current Network Participation Agreement, who signed it and when, and, while unsigned and a property already shares, the date the grace period ends. Setting a property's sharingMode to network or collab answers 409 agreement_required until it is signed; an owner signs with `bivrotha legal sign network-agreement` or in the dashboard.",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/legal/network-agreement?${orgQuery(orgOf(a, c))}`),
};
