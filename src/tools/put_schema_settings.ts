import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "put_schema_settings",
  access: "write",
  toolset: "events",
  op: "PUT /schemas/settings",
  idempotent: true,
  description:
    "Set an event's allowed schema changes, sensitive attributes (attribute -> purposes " +
    "allowed to keep it; the edge drops it for any other purpose) and the fields that describe " +
    "an item, not the person (subjectMatter: path -> item; a sensitive word in a product title " +
    "then keeps the event, and nothing is inferred from the field). eventName * is the default " +
    "row for every event and takes subjectMatter only. With propertyId the row is that " +
    "property's own and replaces the org-wide one for it. Replaces the whole row.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      propertyId: S.property,
      compatibility: { enum: ["none", "minor", "major"] },
      sensitive: { type: "object", additionalProperties: { type: "array", items: S.str } },
      subjectMatter: {
        type: "object",
        description:
          "Attribute path -> item. Top-level names or dotted paths; array items without an index (items.title)",
        additionalProperties: { enum: ["item"] },
      },
    },
    ["eventName"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/settings?${orgQuery(orgOf(a, c))}`,
      put({
        eventName: str(a, "eventName"),
        ...(a.propertyId ? { propertyId: a.propertyId } : {}),
        compatibility: opt(a, "compatibility") ?? "major",
        sensitive: a.sensitive ?? {},
        subjectMatter: a.subjectMatter ?? {},
      }),
    ),
};
