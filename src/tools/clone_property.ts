import { enc, mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const SECTIONS = ["flags", "sdkConfig", "eventPolicy", "consent", "network"];

/** Group: properties (OP-16). */
export const tool: Tool = {
  name: "clone_property",
  access: "write",
  toolset: "config",
  op: "POST /properties/{id}/clone",
  description:
    "Make a new property in `environment` (dev, staging or prod) with the settings of an existing one: flags and experiment designs (experiments arrive as drafts), the SDK config without its endpoint, the event policy, the consent settings and the network controls, as `include` names them (default all five). Labels, niche, trusted proxies and time zone are copied too. API keys, domains, the public key, the sharing mode (the clone is private) and the data region are never copied, so the clone starts with no traffic. Counts against the plan's property limit (402 plan_limit_reached). In an org with environment isolation a staging or dev clone is created in that environment's space. A sensitive setting (consent, network controls) needs an approved config approval when the org requires one: pass approval. Returns {property, copied}. To bring later changes of the source to the clone, use promote_property.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      environment: { enum: ["dev", "staging", "prod"] },
      name: { type: "string", description: "Default: the source's name and the environment" },
      include: { type: "array", items: { enum: SECTIONS }, minItems: 1, maxItems: 5 },
      approval: { type: "string", format: "uuid" },
    },
    ["propertyId", "environment"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/clone?${orgQuery(orgOf(a, c))}`,
      post({
        environment: str(a, "environment"),
        ...(opt(a, "name") ? { name: str(a, "name") } : {}),
        ...(Array.isArray(a.include) ? { include: a.include } : {}),
      }),
      opt(a, "approval") ? { "x-config-approval": str(a, "approval") } : {},
    ),
};
