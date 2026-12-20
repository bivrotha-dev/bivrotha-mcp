import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas (DX-106). */
export const tool: Tool = {
  name: "schema_impact",
  access: "read",
  toolset: "events",
  op: "POST /schemas/impact",
  description:
    "Before editing an event schema: which audiences, journeys, destination mappings and filters, " +
    "computed traits, transformations, flags and experiments read the events or fields you are about " +
    "to remove, retype or rename. Give changes [{event, field?, change}]: change is removed, " +
    "type_changed, added or renamed; field is a dot path under the event's properties (items.price), " +
    "absent for the whole event. Each answer item lists references by kind with the object's id, name " +
    "and where it reads the field. Nothing is changed.",
  inputSchema: obj(
    {
      orgId: S.org,
      changes: {
        type: "array",
        minItems: 1,
        maxItems: 200,
        items: obj(
          {
            event: { type: "string", description: "Event name." },
            field: {
              type: "string",
              description: "Dot path under the event's properties; omit for the whole event.",
            },
            change: { enum: ["removed", "type_changed", "added", "renamed"] },
          },
          ["event", "change"],
        ),
      },
    },
    ["changes"],
  ),
  run: (a, c) => mgmt(c, `/schemas/impact?${orgQuery(orgOf(a, c))}`, post({ changes: a.changes })),
};
