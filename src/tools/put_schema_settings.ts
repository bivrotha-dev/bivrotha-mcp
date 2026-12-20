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
    "(staff and support build none unless set). Renames and deprecations (EV-60): aliases are " +
    "old event names that now mean this event (the edge stores them under this name and warns " +
    "renamed:use_<name>, 409 alias_conflict when a name is taken), fieldAliases maps an old " +
    "attribute to its new one, deprecated ({since, sunset, replacement}; null clears) marks the " +
    "event on its way out and deprecatedFields does the same per attribute: senders get a " +
    "deprecated warning, and after the sunset the use follows the schema mode. Omitted renames " +
    "and deprecations keep their saved value; the rest of the row is replaced. aspects (auto, explicit, off; null " +
    "follows the property's aspectsMode) is how this event's fields are read as aspects: explicit reads only " +
    "full aspect keys and schema fields annotated x-aspect, off reads nothing.",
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
      deprecated: {
        type: ["object", "null"],
        description:
          "The event is on its way out: { since, sunset?, replacement? } (ISO date-times); null clears",
        properties: { since: S.str, sunset: S.str, replacement: S.str },
        required: ["since"],
      },
      aliases: {
        type: "array",
        maxItems: 20,
        items: S.str,
        description: "Old event names that now mean this event",
      },
      fieldAliases: {
        type: "object",
        description: "Old top-level attribute -> new attribute (at most 50)",
        additionalProperties: S.str,
      },
      deprecatedFields: {
        type: "object",
        description: "Attribute -> { since, sunset?, replacement? } (at most 50)",
        additionalProperties: {
          type: "object",
          properties: { since: S.str, sunset: S.str, replacement: S.str },
          required: ["since"],
        },
      },
      aspects: { enum: ["auto", "explicit", "off", null] },
    },
    ["eventName"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/settings?${orgQuery(orgOf(a, c))}`,
      // only what was given: the API fills the rest (major, none sensitive, normal) and keeps what it holds
      put({
        eventName: str(a, "eventName"),
        ...(a.propertyId ? { propertyId: a.propertyId } : {}),
        compatibility: opt(a, "compatibility") ?? "major",
        sensitive: a.sensitive ?? {},
        subjectMatter: a.subjectMatter ?? {},
        interestSignal: opt(a, "interestSignal") ?? "normal",
        interestSignalByRole: a.interestSignalByRole ?? {},
        // EV-60: left out, the saved value stays
        ...(a.deprecated !== undefined ? { deprecated: a.deprecated } : {}),
        ...(a.aliases !== undefined ? { aliases: a.aliases } : {}),
        ...(a.fieldAliases !== undefined ? { fieldAliases: a.fieldAliases } : {}),
        ...(a.deprecatedFields !== undefined ? { deprecatedFields: a.deprecatedFields } : {}),
        aspects: a.aspects ?? null,
      }),
    ),
};
