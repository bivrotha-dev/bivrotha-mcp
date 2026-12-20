import { json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "map_aspect",
  access: "write",
  toolset: "events",
  op: "PUT /aspects/mappings",
  idempotent: true,
  preview: (a) =>
    `from now on read the field ${String(a.sourcePath)} of ${String(a.event) === "*" ? "every event" : `the event ${String(a.event)}`} as the aspect ${String(a.aspect)}: ` +
    `value map ${JSON.stringify(a.valueMap ?? "none")}, unit ${String(a.unit ?? "none")}. ` +
    "The field stays on the event; an aspect the event sends itself wins.",
  description:
    "Store a mapping from one of the org's event fields to a standard aspect (PUT /aspects/mappings), " +
    "so the engine reads the field as the aspect and the sender keeps its field names. event is an " +
    "event name or `*`; sourcePath is a JSON pointer like /shipMode; aspect is a key from " +
    "suggest_aspects or search_aspects. valueMap turns the sender's values into the aspect's enum " +
    "values (suggest_aspects returns it); unit is the unit of the sender's numbers (inch, lb, " +
    "currency_minor, percent, fahrenheit ...), converted to the aspect's. Replaces the mapping of " +
    "the same event, field and aspect. A valueMap target that is not a value of the aspect is " +
    "400 body.valueMap rule enum; a disabled aspect is 400 body.aspect rule disabled. Applies to " +
    "events processed from then on.",
  inputSchema: obj(
    {
      orgId: S.org,
      event: { type: "string", minLength: 1, maxLength: 200 },
      sourcePath: {
        type: "string",
        pattern: "^(/[^/]+)+$",
        description: "JSON pointer, /shipMode",
      },
      aspect: S.str,
      valueMap: { type: "object", additionalProperties: { type: "string" } },
      unit: { type: ["string", "null"] },
    },
    ["event", "sourcePath", "aspect"],
  ),
  run: (a, c) =>
    mgmt(c, `/aspects/mappings?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json({
        event: str(a, "event"),
        sourcePath: str(a, "sourcePath"),
        aspect: str(a, "aspect"),
        ...(a.valueMap !== undefined ? { valueMap: a.valueMap } : {}),
        ...(a.unit !== undefined ? { unit: a.unit } : {}),
      }),
    }),
};
