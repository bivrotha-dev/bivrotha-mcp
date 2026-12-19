import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (DX-75). */
export const tool: Tool = {
  name: "connector_catalog",
  access: "read",
  toolset: "config",
  op: "GET /connectors/catalog",
  description:
    "The connectors that can be added (GET /connectors/catalog): for each its id, name, what it " +
    "sends and the fields and secrets a source of it needs. list_connectors shows the ones " +
    "already set up.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/connectors/catalog?${orgQuery(orgOf(a, c))}`),
};
