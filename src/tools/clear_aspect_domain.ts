import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "clear_aspect_domain",
  access: "write",
  toolset: "events",
  op: "DELETE /aspects/domains/{domain}/override",
  preview: (a) => `read aspect domain ${String(a.domain)} from events again`,
  description:
    "Remove this org's whole setting for an aspect domain (DELETE /aspects/domains/{domain}/override): the switch that " +
    "turned it off, and the purposes and personalisation opt-in set with set_aspect_domain, so the domain is read from " +
    "events again with its standard purposes. The counterpart of set_aspect_domain.",
  inputSchema: obj({ orgId: S.org, domain: S.str }, ["domain"]),
  run: (a, c) =>
    mgmt(c, `/aspects/domains/${enc(str(a, "domain"))}/override?${orgQuery(orgOf(a, c))}`, {
      method: "DELETE",
    }),
};
