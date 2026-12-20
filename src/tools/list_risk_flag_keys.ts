import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-102). */
export const tool: Tool = {
  name: "list_risk_flag_keys",
  access: "read",
  toolset: "people",
  op: "GET /profiles/flag-keys",
  description:
    "The org's risk flag keys (MK-102) and whether each is inert until corroborated: key, inert, description. A key never listed is inert: observed entries stay on the profile but audiences read only corroborated and cleared ones. Flags move with the events risk_flag_set, risk_flag_corroborated and risk_flag_cleared (purpose security).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/profiles/flag-keys?${orgQuery(orgOf(a, c))}`),
};
