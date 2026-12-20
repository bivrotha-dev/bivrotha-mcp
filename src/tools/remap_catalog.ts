import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-41). */
export const tool: Tool = {
  name: "remap_catalog",
  access: "write",
  toolset: "catalog",
  op: "POST /catalogs/remap",
  idempotent: true,
  description:
    "Map a catalog's items again with the current category map and synonyms (POST /catalogs/remap), page by page until done, and answer the totals {catalog, remapped, changed}. Items whose taxonomy was sent by the caller are never touched. Safe to repeat. `maxPages` (default 100, 500 items each) stops a very large catalog early and answers `nextCursor` to continue from with `cursor`.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: { ...S.str, description: "Default `default`" },
      cursor: { ...S.str, description: "The nextCursor of an earlier call" },
      maxPages: { type: "integer", minimum: 1, maximum: 1000 },
    },
    [],
  ),
  run: async (a, c) => {
    const catalog = String(a.catalog ?? "default");
    const max = Number(a.maxPages ?? 100);
    let cursor = a.cursor === undefined ? undefined : String(a.cursor);
    let remapped = 0;
    let changed = 0;
    for (let i = 0; i < max; i++) {
      const r = (await mgmt(
        c,
        `/catalogs/remap?${orgQuery(orgOf(a, c))}`,
        post({ catalog, ...(cursor ? { cursor } : {}) }),
      )) as { remapped: number; changed: number; nextCursor: string | null };
      remapped += r.remapped;
      changed += r.changed;
      cursor = r.nextCursor ?? undefined;
      if (!cursor) return { catalog, remapped, changed, nextCursor: null };
    }
    return { catalog, remapped, changed, nextCursor: cursor };
  },
};
