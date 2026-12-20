import { mgmt, obj, post, put, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (REC-3). */
export const tool: Tool = {
  name: "replace_catalog_items",
  access: "sensitive",
  toolset: "catalog",
  output: OUT.replace_catalog_items,
  destructive: true,
  preview: (a) =>
    `Replace catalog "${String(a.catalog ?? "default")}" with ${(a.items as unknown[] | undefined)?.length ?? 0} items: every other item is deleted.`,
  description:
    "Replace a whole recommendation catalog (any size): opens a replace session, sends the items in " +
    "chunks of 1000, then commits. Items not sent are deleted; a failure aborts with nothing deleted. With `owner` only that seller's items are replaced (every item must carry that owner). " +
    "A commit that would delete more than the catalog's replaceMaxDeleteShare, or an empty one, answers 409 and keeps the session's items: `force` accepts it, `takeover` aborts another open session of the same scope. `purgeSignals` also deletes the signal rows of the deleted items. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      catalog: S.str,
      items: { type: "array", items: { type: "object" } },
      owner: { ...S.str, description: "Replace only this seller's items" },
      force: { type: "boolean", description: "Accept a replace that would delete too much" },
      purgeSignals: {
        type: "boolean",
        description:
          "Also delete the co-visit, co-buy, popularity and view/purchase rows of every item the commit deletes (for ids that will be reused). 409 item_in_other_catalog when another catalog holds one of them.",
      },
      takeover: { type: "boolean", description: "Abort another open session of the same scope" },
      confirm: S.confirm,
    },
    ["items"],
  ),
  run: async (a, c) => {
    const catalog = String(a.catalog ?? "default");
    const items = (a.items as unknown[]) ?? [];
    const scope = a.owner ? { owner: String(a.owner) } : {};
    if (c.dryRun) {
      // The begin call alone is dry-run (it checks permission, plan and approval); nothing is
      // uploaded. The counts come from comparing the ids sent with the ids stored.
      const begin = (await mgmt(
        c,
        "/catalogs/items/replace",
        post({ catalog, ...scope }),
      )) as object;
      const stored = new Set<string>();
      for (let cursor = ""; ; ) {
        const q = new URLSearchParams({ catalog, limit: "1000", ...(cursor ? { cursor } : {}) });
        const page = (await mgmt({ ...c, dryRun: false }, `/catalogs/items?${q}`)) as {
          items?: { id: string }[];
          nextCursor?: string | null;
        };
        for (const i of page?.items ?? []) stored.add(i.id);
        if (!page?.nextCursor) break;
        cursor = page.nextCursor;
      }
      const sent = new Set(items.map((i) => String((i as { id?: unknown }).id)));
      const updated = [...sent].filter((id) => stored.has(id)).length;
      return {
        ...begin,
        counts: { created: sent.size - updated, updated, deleted: stored.size - updated },
      };
    }
    const { replaceId } = (await mgmt(
      c,
      "/catalogs/items/replace",
      post({ catalog, ...scope, ...(a.takeover ? { takeover: true } : {}) }),
    )) as {
      replaceId: string;
    };
    try {
      let upserted = 0;
      for (let i = 0; i < items.length; i += 1000) {
        const r = (await mgmt(
          c,
          "/catalogs/items",
          put({ catalog, mode: "replace", replaceId, items: items.slice(i, i + 1000) }),
        )) as { upserted?: number };
        upserted += r?.upserted ?? 0;
      }
      const done = (await mgmt(
        c,
        "/catalogs/items/replace/commit",
        post({
          catalog,
          replaceId,
          ...(a.force ? { force: true } : {}),
          ...(a.purgeSignals ? { purgeSignals: true } : {}),
        }),
      )) as {
        deleted?: number;
        purged?: unknown;
      };
      return {
        catalog,
        replaceId,
        upserted,
        deleted: done?.deleted ?? 0,
        ...(done?.purged ? { purged: done.purged } : {}),
      };
    } catch (e) {
      await mgmt(c, `/catalogs/items/replace?replaceId=${encodeURIComponent(replaceId)}`, {
        method: "DELETE",
      }).catch(() => undefined);
      throw e;
    }
  },
};
