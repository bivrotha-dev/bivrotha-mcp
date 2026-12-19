import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-12). */
export const tool: Tool = {
  name: "trait_history",
  access: "read",
  toolset: "people",
  op: "GET /profiles/traits/history",
  description:
    "How a person's customer traits changed, newest first: key, value after and before (null value = removed), source, who set it (event, api:<actor>, engine), the event and when. Pass key for one trait; nextCursor goes back as cursor.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      key: { type: "string", description: "Only this trait" },
      limit: { type: "integer", minimum: 1, maximum: 500 },
      cursor: S.str,
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/traits/history?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
        key: opt(a, "key"),
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
