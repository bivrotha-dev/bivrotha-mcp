import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-27). */
export const tool: Tool = {
  name: "import_catalog_items",
  access: "write",
  toolset: "catalog",
  op: "POST /catalogs/items/import",
  description:
    "Queue a background import of a catalog file at an https url (NDJSON by default, or json, csv, product_xml; gzip is detected). Answers {id, status, statusUrl} at once; follow it with get_catalog_import. mode `upsert` (default) keeps items not in the file; `replace` deletes them once the whole file was read and at most maxRejects lines (default 0) were rejected.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: S.str,
      url: { type: "string", description: "https url of the file" },
      format: { type: "string", enum: ["ndjson", "json", "csv", "product_xml"] },
      compression: { type: "string", enum: ["auto", "gzip", "none"] },
      mode: { type: "string", enum: ["upsert", "replace"] },
      replaceId: { type: "string", description: "A replace session: the file only stages its ids" },
      maxRejects: { type: "integer", minimum: 0 },
    },
    ["url"],
  ),
  sensitiveWhen: (a) => a.mode === "replace" && !a.replaceId,
  preview: (a) =>
    `Import ${String(a.url).split("?")[0]} into catalog ${String(a.catalog ?? "default")} and delete every item the file does not hold.`,
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/catalogs/items/import?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({ ...body, catalog: a.catalog ?? "default", url: str(a, "url") }),
    });
  },
};
