import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-92). */
export const tool: Tool = {
  name: "put_analytics_dimensions",
  access: "write",
  toolset: "analytics",
  op: "PUT /analytics/dimensions",
  preview: (a) =>
    `replace the declared analytics dimensions with ${
      Array.isArray(a.dimensions) ? a.dimensions.length : "?"
    } path(s): paths left out stop being kept on new events`,
  description:
    "Replace the declared analytics dimensions (PUT /analytics/dimensions; schemas.manage): the whole list, at most 64 paths per event name and 200 in all. A path is 1 to 4 keys joined by a dot (item.category), no array indexes; event * covers every event. From now on each stored event keeps the value under that key ahead of the cap. Older events are not changed: use backfill_analytics_dimension, which recovers only what the stored row still holds and reports the rest as missing.",
  inputSchema: obj(
    {
      orgId: S.org,
      dimensions: {
        type: "array",
        maxItems: 200,
        items: {
          type: "object",
          properties: {
            event: { type: "string", minLength: 1, maxLength: 120, default: "*" },
            path: { type: "string", minLength: 1, maxLength: 64 },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
    },
    ["dimensions"],
  ),
  run: (a, c) =>
    mgmt(c, `/analytics/dimensions?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json({ dimensions: a.dimensions }),
    }),
};
