import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (IN-55). */
export const tool: Tool = {
  name: "reset_warehouse_export",
  access: "write",
  toolset: "config",
  op: "POST /warehouse/exports/{id}/reset",
  description:
    "Move a warehouse export's cursor back (to `to`, default the beginning of the dataset) and run it again on the " +
    "next poll (POST /warehouse/exports/{id}/reset). File names derive from the starting cursor, so a bucket gets the " +
    "same keys again and a table sink replaces the rows of the same files; a BigQuery table loads with new job ids, " +
    "so truncate it first. 409 export_running while a run is in progress.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The warehouse export's id" },
      to: {
        type: "string",
        format: "date-time",
        description: "Rows after this time are exported again",
      },
    },
    ["id"],
  ),
  run: (a, c) => {
    const to = opt(a, "to");
    return mgmt(c, `/warehouse/exports/${enc(str(a, "id"))}/reset?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify(to ? { to } : {}),
    });
  },
};
