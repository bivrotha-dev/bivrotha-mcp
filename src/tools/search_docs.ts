import { call, obj, opt, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: docs (DX-75). Calls the one docs search of the site (DX-99); no second index here. */
export const tool: Tool = {
  name: "search_docs",
  access: "read",
  toolset: "core",
  op: "GET /docs/search",
  description:
    "Search the Bivrotha docs (GET /docs/search; public, needs no token): pages, sections, " +
    "package READMEs and API operations. Each result has title, heading, kind, url, " +
    "markdownUrl (the page as Markdown, also readable as the resource bivrotha://docs/<slug>) " +
    "and a snippet. kind narrows to page, section, package or operation. Search before " +
    "guessing a field, a code or a command.",
  inputSchema: obj(
    {
      query: { ...S.str, description: "Words to search for, e.g. idempotency or dry run" },
      kind: { enum: ["page", "section", "package", "operation"] },
      limit: { type: "integer", minimum: 1, maximum: 10 },
    },
    ["query"],
  ),
  run: (a, c) => {
    const q = new URLSearchParams({ q: String(a.query ?? "").trim() });
    if (!q.get("q")) throw new Error("query is required");
    const kind = opt(a, "kind");
    if (kind) q.set("kind", kind);
    q.set("limit", num(a, "limit") ?? "10");
    return call(c, `${c.apiUrl}/api/v1/docs/search?${q}`, {});
  },
};
