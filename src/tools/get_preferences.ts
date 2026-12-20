import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PREF-1, PREF-5). */
export const tool: Tool = {
  name: "get_preferences",
  access: "read",
  toolset: "people",
  op: "GET /profiles/preferences",
  description:
    "Stored preferences of a subject (stated, inferred and network values). keys (1..50, each a name or an aspect key such as commerce.favorite_brands, which answers the same entry as brand) reads only those entries. With history: true, who or what set each value and when, newest first (key narrows it to one preference; each row has `changes` {added, removed, updated} for lists). With hiddenItems: true, a page of the subject's hide list (hidden_items) with limit and cursor.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      history: { type: "boolean", description: "List who or what set each value" },
      keys: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 50,
        description: "Read only these preference keys; a name or an aspect key",
      },
      key: { type: "string", description: "With history: only this preference key" },
      hiddenItems: { type: "boolean", description: "Page the hide list instead" },
      cursor: { type: "string", description: "With hiddenItems: the previous page's nextCursor" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
        history: a.history === true ? "1" : undefined,
        hiddenItems: a.hiddenItems === true ? "1" : undefined,
        key: opt(a, "key"),
        keys: Array.isArray(a.keys) && a.keys.length ? a.keys.join(",") : undefined,
        cursor: opt(a, "cursor"),
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
      })}`,
    ),
};
