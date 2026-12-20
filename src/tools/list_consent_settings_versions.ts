import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent region policies (docs/consent/regions-and-defaults.md). */
export const tool: Tool = {
  name: "list_consent_settings_versions",
  access: "read",
  toolset: "people",
  op: "GET /consent/settings/versions",
  description:
    "The versions of the org's consent region policies (or one property's), newest first: who changed them, when, which fields, and revertedTo when a version was restored. Give version to read one version's value (with diffAgainst for the changed fields since another version).",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    version: { type: "integer", minimum: 1, description: "Read this one version" },
    diffAgainst: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) => {
    const org = orgOf(a, c);
    const one = typeof a.version === "number";
    return mgmt(
      c,
      `/consent/settings/versions${one ? `/${a.version}` : ""}?${orgQuery(org, {
        propertyId: opt(a, "propertyId"),
        ...(one && typeof a.diffAgainst === "number" ? { diff: String(a.diffAgainst) } : {}),
        ...(!one && typeof a.limit === "number" ? { limit: String(a.limit) } : {}),
      })}`,
    );
  },
};
