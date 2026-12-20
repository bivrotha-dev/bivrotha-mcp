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
    "property's own and replaces the org-wide one for it. interestSignal (none, weak, normal, " +
    "strong; default normal) sets how much the event builds interest: none keeps the event and " +
    "builds no interest, session or action; interestSignalByRole overrides it per context.role " +
    "(staff and support build none unless set). aspects (auto, explicit, off; null follows the " +
    "property's aspectsMode) is how this event's fields are read as aspects: explicit reads only full " +
    "aspect keys and schema fields annotated x-aspect, off reads nothing. Replaces the whole row.",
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
      interestSignal: { enum: ["none", "weak", "normal", "strong"] },
      interestSignalByRole: {
        type: "object",
        description: "context.role (a lower-case slug) -> none, weak, normal or strong",
        additionalProperties: { enum: ["none", "weak", "normal", "strong"] },
      },
      aspects: { enum: ["auto", "explicit", "off", null] },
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
        interestSignal: opt(a, "interestSignal") ?? "normal",
        interestSignalByRole: a.interestSignalByRole ?? {},
        aspects: a.aspects ?? null,
      }),
    ),
};
