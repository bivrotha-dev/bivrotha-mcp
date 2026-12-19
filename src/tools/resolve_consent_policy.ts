import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent region policies (docs/consent/regions-and-defaults.md). */
export const tool: Tool = {
  name: "resolve_consent_policy",
  access: "read",
  toolset: "people",
  op: "GET /consent/settings/resolve",
  description:
    "Which region policy row applies to a place, and what an event there keeps: the names tried in order (CC-SUB, CC, groups, '*'), the row that matched with its scope and updatedAt, its mode and default purposes, what GPC and DNT would remove, and the outcome (purposes kept and removed, lane profile or anonymous, reason). country is an ISO code (CA), subdivision the part after the dash (QC). gpc / dnt assume the signal; subject reads that person's stored consent. Use it to answer why an event was kept or dropped.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      country: { type: "string", description: "ISO 3166-1 alpha-2, e.g. CA" },
      subdivision: { type: "string", description: "The part after the dash, e.g. QC" },
      gpc: { type: "boolean", description: "Assume the request carried Sec-GPC: 1" },
      dnt: { type: "boolean", description: "Assume the request carried DNT: 1" },
      subject: { type: "string", description: "Read this person's stored consent" },
    },
    ["country"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/settings/resolve?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        country: str(a, "country"),
        subdivision: opt(a, "subdivision"),
        gpc: a.gpc ? "1" : undefined,
        dnt: a.dnt ? "1" : undefined,
        subject: opt(a, "subject"),
      })}`,
    ),
};
