import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "set_aspect_domain",
  access: "write",
  toolset: "events",
  op: "PUT /aspects/domains/{domain}/override",
  preview: (a) =>
    `switch aspect domain ${String(a.domain)} off for this org: no aspect of it is read from events, stored or computed`,
  description:
    "Switch a whole aspect domain off for this org (PUT /aspects/domains/{domain}/override with {disabled: true}). " +
    "Use it when a field you already send (account, location) shares an aspect domain's name and you do not " +
    "want it read as aspects; declaring the field in your event schema shields that field alone. " +
    "clear_aspect_domain switches the domain back on. " +
    "list_aspect_collisions shows which of your fields clash.",
  inputSchema: obj({ orgId: S.org, domain: S.str }, ["domain"]),
  run: (a, c) =>
    mgmt(c, `/aspects/domains/${enc(str(a, "domain"))}/override?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json({ disabled: true }),
    }),
};
