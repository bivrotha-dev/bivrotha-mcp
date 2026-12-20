import { mgmt, obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const FILTER = {
  type: "object",
  description: "Every item matching all keys is deleted; at least one key",
  properties: {
    owner: S.str,
    category: S.str,
    brand: S.str,
    available: { type: "boolean" },
    taxonomySource: { type: "string", enum: ["auto", "manual", "mapped", "none"] },
    updatedBefore: { type: "string", description: "RFC 3339" },
  },
};

/** Group: recommendation catalog items (RC-37). */
export const tool: Tool = {
  name: "delete_catalog_items",
  access: "write",
  toolset: "catalog",
  op: "DELETE /catalogs/items",
  destructive: true,
  description:
    "Delete recommendation catalog items by `ids` (1-1000) or by `filter` (owner, category, brand, available, taxonomySource, updatedBefore; one of ids or filter, never both). " +
    "With a filter, call it first with `dryRun: true`: it deletes nothing and answers {wouldDelete}; tell the user that count, then call again without dryRun. Deleting needs the user's confirmation (confirmationToken). To delete everything, delete the catalog instead. A plain delete keeps the co-visit, popularity and interaction rows of an id; `purgeSignals: true` (ids only) deletes them too.",
  inputSchema: obj(
    {
      catalog: S.str,
      ids: { type: "array", items: { type: "string" }, maxItems: 1000 },
      filter: FILTER,
      dryRun: { type: "boolean", description: "With filter: count only, delete nothing" },
      purgeSignals: {
        type: "boolean",
        description:
          "With ids: also delete the co-visit, co-buy, popularity and view/purchase rows of the ids. Use it for an id that will be reused for something else; a plain delete keeps them, so a re-added id is the same item to the signals. 409 item_in_other_catalog when another catalog holds an id.",
      },
      reason: {
        type: "string",
        enum: ["removed", "sold"],
        description:
          "With ids: why they go. `sold` records each as a sale, which starts the journeys whose entry is a sold change; default removed. Prefer marking a sold item available:false and keeping it.",
      },
      confirm: S.confirm,
    },
    [],
  ),
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    a.filter
      ? `Delete every item of catalog "${String(a.catalog ?? "default")}" matching ${JSON.stringify(a.filter)} (run with dryRun first to see how many).`
      : `Delete ${(a.ids as unknown[] | undefined)?.length ?? 0} items from catalog "${String(a.catalog ?? "default")}"${a.purgeSignals ? " and purge their co-visit, popularity and interaction rows" : ""}.`,
  run: (a, c) =>
    mgmt(c, "/catalogs/items", {
      method: "DELETE",
      body: JSON.stringify({
        catalog: a.catalog ?? "default",
        ...(a.ids ? { ids: a.ids } : {}),
        ...(a.filter ? { filter: a.filter } : {}),
        ...(a.dryRun ? { dryRun: true } : {}),
        ...(a.purgeSignals ? { purgeSignals: true } : {}),
        ...(a.reason === "sold" ? { reason: "sold" } : {}),
      }),
    }),
};
