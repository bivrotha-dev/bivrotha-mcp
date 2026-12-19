import { listPages, obj, opt, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_all",
  access: "read",
  description:
    "Any management list (path like /audiences, /flags, /schemas, /aspects), keyset-paged: one page with " +
    "cursor, or all: true to follow nextCursor to the end (capped at maxItems, default 1000). query takes " +
    "sort (e.g. -createdAt,name), search, limit and filter[field]; the same sort is kept across pages.",
  inputSchema: obj(
    {
      orgId: S.org,
      path: S.str,
      query: { type: "object", additionalProperties: { type: "string" } },
      cursor: S.str,
      all: S.all,
      maxItems: { type: "integer" },
    },
    ["path"],
  ),
  run: (a, c) => {
    const path = `/${str(a, "path")
      .replace(/^\/+/, "")
      .replace(/^api\/v1\//, "")}`;
    if (path.includes("?")) throw new Error("put parameters in query, not in path");
    const q = orgQuery(orgOf(a, c), {
      ...((a.query as Record<string, string> | undefined) ?? {}),
      cursor: opt(a, "cursor"),
    });
    return listPages(
      c,
      path,
      q,
      a.all === true,
      typeof a.maxItems === "number" ? a.maxItems : 1000,
    );
  },
};
