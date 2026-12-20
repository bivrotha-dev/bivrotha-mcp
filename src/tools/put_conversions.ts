import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-54). */
export const tool: Tool = {
  name: "put_conversions",
  access: "write",
  toolset: "analytics",
  op: "PUT /analytics/conversions",
  preview: (a) =>
    `set the conversion events of property ${String(a.propertyId)} to ${
      Array.isArray(a.conversions)
        ? a.conversions.map((x) => String((x as { event?: unknown }).event)).join(", ")
        : "?"
    }: past report numbers change as the last 90 days are rewritten`,
  description:
    "Set the conversion events of a property (PUT /analytics/conversions; property.manage): 1 to 20 events in order, each with an optional valueAttr (the attribute its value is read from) and at most one primary (default the first), which the reports use when they are not told one. Past numbers change with the list: a job rewrites the stored conversions of the last 90 days (its id is in the answer under backfill; a stored event keeps its revenue but not other attributes, so valueAttr is read from events that arrive after the change). Events removed from the list lose their stored conversions.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.uuid,
      conversions: {
        type: "array",
        minItems: 1,
        maxItems: 20,
        items: {
          type: "object",
          properties: {
            event: { type: "string", minLength: 1, maxLength: 120 },
            valueAttr: {
              type: ["string", "null"],
              description: "Where the conversion's value is read from",
            },
            primary: { type: "boolean" },
          },
          required: ["event"],
          additionalProperties: false,
        },
      },
    },
    ["propertyId", "conversions"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/analytics/conversions?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
