import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PREF-1, PREF-5). */
export const tool: Tool = {
  name: "get_preferences",
  access: "read",
  toolset: "people",
  op: "GET /profiles/preferences",
  description:
    "Stored preferences of a subject (stated, inferred and network values). With history: true, who or what set each value and when, newest first.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      history: { type: "boolean", description: "List who or what set each value" },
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
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
      })}`,
    ),
};
