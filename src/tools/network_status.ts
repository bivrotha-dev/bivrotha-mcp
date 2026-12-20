import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network.md#network-blockers). */
export const tool: Tool = {
  name: "network_status",
  access: "read",
  toolset: "config",
  op: "GET /network",
  description:
    "The org's network position: its sharing mode, what each property shares and gets back, what the org is entitled to, and `blockers`: for the org and for each property the reasons nothing is shared (mode_private, member_policy_sharing_off, no_subject_granted_network_contribution, no_events_30d, no_taxonomy_mappings, events_blocked_by_controls, environment_not_prod, benchmark_contribution_off), each with a message and a fix. A property with no blockers shares. The consent blocker is a 30-day heuristic over stored receipts.",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/network?${orgQuery(orgOf(a, c))}`),
};
