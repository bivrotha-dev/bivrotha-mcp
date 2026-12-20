import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "mapping_values_put",
  access: "write",
  toolset: "events",
  op: "PUT /mappings/values",
  preview: (a) =>
    `map ${a.map && typeof a.map === "object" ? Object.keys(a.map).length : 0} value(s) of ${String(a.field)}${a.eventName ? ` on ${String(a.eventName)}` : " of catalog items"} to taxonomy nodes (mode ${String(a.mode ?? "merge")})`,
  description:
    "Map many values of one field to public taxonomy nodes in one call (PUT /mappings/values, up to " +
    "5000 entries). With eventName the field is an attribute of that event name (category or a JSON " +
    "pointer such as /product/type); without it, a catalog item field: category or brand. map is " +
    "your value to a node id from list_taxonomy; null removes the entry; mode replace also removes " +
    "the entries not sent. Values are compared without case, spacing or punctuation. A node that " +
    "does not exist or is sensitive answers 400 naming map.<value>; nothing is stored then. " +
    "Mapped values build the node and its ancestors, which can become network-shareable interests " +
    "where the org's sharing mode allows it. Use mappings_unmapped to see what is left.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      field: S.str,
      map: {
        type: "object",
        minProperties: 1,
        maxProperties: 5000,
        additionalProperties: { type: ["string", "null"] },
      },
      mode: { type: "string", enum: ["merge", "replace"] },
    },
    ["field", "map"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/mappings/values?${orgQuery(orgOf(a, c))}`,
      put({
        field: a.field,
        map: a.map,
        ...(a.eventName ? { eventName: a.eventName } : {}),
        ...(a.mode ? { mode: a.mode } : {}),
      }),
    ),
};
