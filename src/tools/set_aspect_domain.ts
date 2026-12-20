import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "set_aspect_domain",
  access: "write",
  toolset: "events",
  op: "PUT /aspects/domains/{domain}/override",
  preview: (a) =>
    a.disabled === false || a.disabled === undefined
      ? `read aspect domain ${String(a.domain)} from events again`
      : `switch aspect domain ${String(a.domain)} off for this org: no aspect of it is read from events, stored or computed`,
  description:
    "Switch a whole aspect domain off for this org, or back on (PUT or DELETE /aspects/domains/{domain}/override). " +
    "Use it when a field you already send (account, location) shares an aspect domain's name and you do not " +
    "want it read as aspects; declaring the field in your event schema shields that field alone. " +
    "disabled true switches the domain off; disabled false removes the switch. " +
    "list_aspect_collisions shows which of your fields clash.",
  inputSchema: obj({ orgId: S.org, domain: S.str, disabled: { type: "boolean" } }, [
    "domain",
    "disabled",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/domains/${enc(str(a, "domain"))}/override?${orgQuery(orgOf(a, c))}`,
      a.disabled === true ? { method: "PUT", ...json({ disabled: true }) } : { method: "DELETE" },
    ),
};
