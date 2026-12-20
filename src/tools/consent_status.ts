import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "consent_status",
  access: "read",
  toolset: "people",
  op: "GET /agents/consent",
  description:
    "Stored consent for the person a subject belongs to: scopes granted and denied (the newest answer across every linked id wins), the ids read, GPC (stored signal and since when), the region the person was last seen in, jurisdiction mode and receipt history. With propertyId, read as that property sees the person (CS-13). purposeState and scopes tell granted, denied, unset (never asked) and default (the region collects it by default) apart per purpose and per scope (CS-16); region judges the defaults. Nothing stored means unknown, treated as denied.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      region: {
        type: "string",
        description: "Country (US) or subdivision (CA-QC) to judge defaults in",
      },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/agents/consent?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        ...(opt(a, "propertyId") ? { propertyId: opt(a, "propertyId") } : {}),
        ...(opt(a, "region") ? { region: opt(a, "region") } : {}),
      })}`,
    ),
};
