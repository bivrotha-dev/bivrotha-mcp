import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-39). */
export const tool: Tool = {
  name: "erase_catalog_owner",
  access: "sensitive",
  toolset: "catalog",
  op: "POST /catalogs/owners/erase",
  destructive: true,
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Erase everything stored under catalog owner ${String(a.owner)}${
      Array.isArray(a.catalogs) && a.catalogs.length ? ` in ${a.catalogs.join(", ")}` : ""
    }: its items disappear from recommendations at once, with the co-visit, co-buy and popularity rows that name them and the item id on feedback lines. Buyers' history is kept. This cannot be undone.`,
  description:
    "Erase everything stored under a catalog owner id (a marketplace seller): the owner's items, the co-visit, co-buy and popularity rows that name them, inbox rows and the item id on recommendation feedback lines. " +
    "Call it first with `dryRun: true`: it deletes nothing and answers the counts {items, covisitRows, cobuyRows, popularityRows, feedbackLines, inboxRows, exposureRows}; tell the user those counts, then call again without dryRun. " +
    "Erasing needs the user's confirmation (confirmationToken). When the owner is a person, the same erasure runs with create_dsr `includeOwned`.",
  inputSchema: obj(
    {
      orgId: S.org,
      owner: { ...S.str, description: "The catalog owner id" },
      catalogs: {
        type: "array",
        items: { type: "string" },
        description: "Only these catalogs; default all",
      },
      dryRun: { type: "boolean", description: "Count only, delete nothing" },
      confirm: S.confirm,
    },
    ["owner"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/owners/erase?${orgQuery(orgOf(a, c))}`,
      post({
        owner: str(a, "owner"),
        ...(Array.isArray(a.catalogs) && a.catalogs.length ? { catalogs: a.catalogs } : {}),
        ...(a.dryRun ? { dryRun: true } : {}),
      }),
    ),
};
