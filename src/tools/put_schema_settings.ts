import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "put_schema_settings",
  access: "write",
  description:
    "Set an event's allowed schema changes and sensitive attributes (attribute -> purposes " +
    "allowed to keep it; the edge drops it for any other purpose).",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      compatibility: { enum: ["none", "minor", "major"] },
      sensitive: { type: "object", additionalProperties: { type: "array", items: S.str } },
    },
    ["eventName"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/settings?${orgQuery(orgOf(a, c))}`,
      put({
        eventName: str(a, "eventName"),
        compatibility: opt(a, "compatibility") ?? "major",
        sensitive: a.sensitive ?? {},
      }),
    ),
};
