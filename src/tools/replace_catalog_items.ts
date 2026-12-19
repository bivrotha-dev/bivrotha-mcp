import { mgmt, obj, post, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (REC-3). */
export const tool: Tool = {
  name: "replace_catalog_items",
  access: "sensitive",
  preview: (a) =>
    `Replace catalog "${String(a.catalog ?? "default")}" with ${(a.items as unknown[] | undefined)?.length ?? 0} items: every other item is deleted.`,
  description:
    "Replace a whole recommendation catalog (any size): opens a replace session, sends the items in " +
    "chunks of 1000, then commits. Items not sent are deleted; a failure aborts with nothing deleted. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    { catalog: S.str, items: { type: "array", items: { type: "object" } }, confirm: S.confirm },
    ["items"],
  ),
  run: async (a, c) => {
    const catalog = String(a.catalog ?? "default");
    const items = (a.items as unknown[]) ?? [];
    const { replaceId } = (await mgmt(c, "/catalogs/items/replace", post({ catalog }))) as {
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
        post({ catalog, replaceId }),
      )) as {
        deleted?: number;
      };
      return { catalog, replaceId, upserted, deleted: done?.deleted ?? 0 };
    } catch (e) {
      await mgmt(c, `/catalogs/items/replace?replaceId=${encodeURIComponent(replaceId)}`, {
        method: "DELETE",
      }).catch(() => undefined);
      throw e;
    }
  },
};
