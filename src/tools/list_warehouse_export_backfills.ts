import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (IN-55). */
export const tool: Tool = {
  name: "list_warehouse_export_backfills",
  access: "read",
  toolset: "config",
  description:
    "A warehouse export's backfills, newest first: range, status (pending, running, done, failed, cancelled), " +
    "rows and files written so far, the folder the files are in (GET /warehouse/exports/{id}/backfills).",
  inputSchema: obj({ orgId: S.org, id: { ...S.uuid, description: "The warehouse export's id" } }, [
    "id",
  ]),
  output: { type: "object", properties: { items: { type: "array", items: { type: "object" } } } },
  run: async (a, c) => ({
    items: await mgmt(
      c,
      `/warehouse/exports/${enc(str(a, "id"))}/backfills?${orgQuery(orgOf(a, c))}`,
    ),
  }),
};
