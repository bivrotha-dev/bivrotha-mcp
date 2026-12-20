import { json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PF-73, PF-75). */
export const tool: Tool = {
  name: "add_preference_entries",
  access: "write",
  toolset: "people",
  op: "PATCH /profiles/preferences",
  description:
    "Add entries to list preferences of a subject without sending the whole list (PATCH). add maps a key to entries; an entry is a value or {value, weight (0..1), expiresAt (future), note}. A list past its cap (100 entries, 10,000 for hidden_items) loses its oldest entries and the answer's `warnings` has a `truncated` entry; nothing is rejected for length. hidden_items is the hide list (item ids the person dismissed); an entry without expiresAt lasts ttlDays (default 90). hidden_sellers and followed_sellers take seller ids (the `owner` of catalog items).",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      add: {
        type: "object",
        description: "key -> array of entries (a string, or {value, weight?, expiresAt?, note?})",
        additionalProperties: { type: "array" },
      },
      ttlDays: { type: "integer", minimum: 1, maximum: 365 },
    },
    ["subject", "add"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      {
        method: "PATCH",
        ...json({ add: a.add, ...(typeof a.ttlDays === "number" ? { ttlDays: a.ttlDays } : {}) }),
      },
    ),
};
