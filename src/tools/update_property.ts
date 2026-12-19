import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "update_property",
  access: "write",
  sensitiveWhen: (a) => a.sharingMode !== undefined,
  preview: (a) => `Change the property's sharing mode to "${String(a.sharingMode)}".`,
  description:
    "Change a property's niche, environment, sharing mode or test mode (testMode: every call to the property, " +
    "its public key included, is a test call; events are kept out of profiles, destinations, billing and " +
    "the network). Changing sharing mode needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      nicheNode: { type: ["string", "null"] },
      sharingMode: { enum: ["private", "network", "collab"] },
      environment: { enum: ["dev", "staging", "prod"] },
      testMode: { type: "boolean", description: "true: every call to this property is a test call" },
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
