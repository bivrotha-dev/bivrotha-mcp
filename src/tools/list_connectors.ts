import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (DX-75). */
export const tool: Tool = {
  name: "list_connectors",
  access: "read",
  toolset: "config",
  op: "GET /connectors",
  description:
    "The inbound connector sources of the org (GET /connectors): each with its connector, source " +
    "key, property, purposes, field mapping and status. Secrets are never returned. " +
    "connector_catalog lists the connectors that can be added.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/connectors?${orgQuery(orgOf(a, c))}`),
};
