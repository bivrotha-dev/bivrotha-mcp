import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "create_destination",
  access: "sensitive",
  preview: (a) =>
    `Create destination "${String(a.name)}" (${String(a.catalogId)}): data will be sent to it.`,
  description:
    "Create a destination from the catalog. Data leaves Bivrotha, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      catalogId: S.str,
      name: S.str,
      config: { type: "object", additionalProperties: { type: "string" } },
      confirm: S.confirm,
    },
    ["catalogId", "name", "config"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations?${orgQuery(orgOf(a, c))}`,
      post({ catalogId: a.catalogId, name: a.name, config: a.config }),
    ),
};
