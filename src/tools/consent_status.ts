import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "consent_status",
  access: "read",
  description:
    "Stored consent for the person a subject belongs to: scopes granted and denied (the newest answer across every linked id wins), the ids read, GPC (stored signal and since when), the region the person was last seen in, jurisdiction mode and receipt history. Nothing stored means unknown, treated as denied.",
  inputSchema: obj({ orgId: S.org, subject: S.str }, ["subject"]),
  run: (a, c) =>
    mgmt(c, `/agents/consent?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`),
};
