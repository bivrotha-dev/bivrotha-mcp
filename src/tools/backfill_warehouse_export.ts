import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (IN-55). */
export const tool: Tool = {
  name: "backfill_warehouse_export",
  access: "write",
  toolset: "config",
  op: "POST /warehouse/exports/{id}/backfill",
  description:
    "Export a range of a warehouse export's dataset again, next to the live export " +
    "(POST /warehouse/exports/{id}/backfill). Rows with a timestamp from `from` to `to` (at most 400 days) go to " +
    "<prefix>/backfill=<backfillId>/ with a cursor of its own; the live export is untouched. One backfill per export and " +
    "three per organization at a time; each tick writes at most 20 files of 10,000 rows and continues on the next. " +
    "A table sink adds the rows to what is already there: delete the range first. Returns 202 with the backfillId; " +
    "read progress with list_warehouse_export_backfills.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The warehouse export's id" },
      from: { type: "string", format: "date-time", description: "Start of the range, RFC 3339" },
      to: { type: "string", format: "date-time", description: "End of the range, RFC 3339" },
    },
    ["id", "from", "to"],
  ),
  run: (a, c) =>
    mgmt(c, `/warehouse/exports/${enc(str(a, "id"))}/backfill?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({ from: str(a, "from"), to: str(a, "to") }),
    }),
};
