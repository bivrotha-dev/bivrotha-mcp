import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_taxonomy",
  access: "read",
  toolset: "events",
  op: "GET /taxonomy",
  description:
    "The network taxonomy this org maps events to (GET /taxonomy): id (parent, a dot, the label as a " +
    "slug), parent, label, halfLifeDays and sensitive. Version 1 has 171 nodes with a commerce " +
    "branch (fashion, collectibles, media, toys, electronics, ...). Look here before " +
    "propose_taxonomy_nodes: a node that exists is not proposed again. Optional search keeps the " +
    "nodes whose id or label contains the text (case-insensitive).",
  inputSchema: obj({ orgId: S.org, search: S.str }),
  run: async (a, c) => {
    const nodes = (await mgmt(c, `/taxonomy?${orgQuery(orgOf(a, c))}`)) as {
      id: string;
      label: string;
    }[];
    const q = typeof a.search === "string" ? a.search.toLowerCase() : "";
    return q ? nodes.filter((n) => `${n.id} ${n.label}`.toLowerCase().includes(q)) : nodes;
  },
};
