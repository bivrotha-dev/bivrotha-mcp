import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "update_property",
  access: "write",
  sensitiveWhen: (a) => a.sharingMode !== undefined,
  preview: (a) => `Change the property's sharing mode to "${String(a.sharingMode)}".`,
  description:
    "Change a property's niche, environment, time zone or sharing mode. Changing sharing mode needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      nicheNode: { type: ["string", "null"] },
      sharingMode: { enum: ["private", "network", "collab"] },
      environment: { enum: ["dev", "staging", "prod"] },
      timezone: {
        type: "string",
        description:
          "IANA time zone (for example America/Los_Angeles) that defines the property's day: daily event budgets reset at its local midnight and analytics days start there. Default UTC.",
      },
      confirm: S.confirm,
    },
    ["propertyId"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm: _c, ...body } = a;
    return mgmt(c, `/properties/${enc(str(a, "propertyId"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
