import { enc, mgmt, obj, orgOf, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent region policies (docs/consent/regions-and-defaults.md). */
export const tool: Tool = {
  name: "set_consent_region_group",
  access: "write",
  toolset: "people",
  op: "PUT /consent/region-groups/{name}",
  idempotent: true,
  description:
    "Create or replace one region group of the org so region policy rows can name it (for example OPT_IN = EEA + UK + CH + CA-QC + BR). name is 4 to 32 characters (A-Z, 0-9, _) and not a built-in group; members are countries (DE), subdivisions (CA-QC) and built-in group names (EEA, UK); groups do not nest. 422 reserved_group_name, overlapping_groups. Needs property.manage and may require approval.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "Group name, e.g. OPT_IN" },
      members: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 300 },
      description: { type: "string", maxLength: 200 },
    },
    ["name", "members"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/region-groups/${enc(str(a, "name"))}`,
      put({
        orgId: orgOf(a, c),
        members: a.members,
        ...(typeof a.description === "string" ? { description: a.description } : {}),
      }),
    ),
};
