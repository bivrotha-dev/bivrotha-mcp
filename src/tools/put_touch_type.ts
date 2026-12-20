import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-53). */
export const tool: Tool = {
  name: "put_touch_type",
  access: "write",
  toolset: "analytics",
  op: "PUT /analytics/attribution/touch-types",
  preview: (a) =>
    `declare the touch type ${String(a.name)} (lookback ${String(a.lookbackDays ?? 30)} days, weight ${String(a.weight ?? 1)}): attribution credits it from the next events on`,
  description:
    "Declare or replace one touch type (PUT /analytics/attribution/touch-types; property.manage). Give where the touch's id is read from: urlParam (a query parameter of the page URL), attribute (an event attribute, dotted path) or eventName (an event whose every occurrence is a touch; the id is read from idAttr). With none of them, only the `touch` event feeds it. lookbackDays is 1-365 (default 30), weight above 0 up to 1 (default 1; 0.5 gives a touch half of a model's credit), exposure true records the touch but credits it only when a report names the type, profileTrait false stops keeping the first touch as acquired.<name>.id. Touches already stored keep the lookback they were recorded with. The id names a partner, a code or a campaign link, never a person.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: {
        type: "string",
        pattern: "^[a-z][a-z0-9_]{0,31}$",
        description: "Not marketing or exposure",
      },
      urlParam: {
        type: ["string", "null"],
        description: "A query parameter of the page URL that names the id",
      },
      attribute: {
        type: ["string", "null"],
        description: "An event attribute (dotted path) that names the id",
      },
      eventName: {
        type: ["string", "null"],
        description: "An event whose every occurrence is a touch of this type",
      },
      idAttr: { type: "string", description: "Where eventName events carry the id (default id)" },
      campaignAttr: {
        type: "string",
        description: "Where a touch's campaign is read from (default campaign)",
      },
      lookbackDays: { type: "integer", minimum: 1, maximum: 365 },
      weight: { type: "number", exclusiveMinimum: 0, maximum: 1 },
      exposure: { type: "boolean" },
      profileTrait: { type: "boolean" },
    },
    ["name"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/analytics/attribution/touch-types?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
