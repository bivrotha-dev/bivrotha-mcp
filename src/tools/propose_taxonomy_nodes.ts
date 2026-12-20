import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "propose_taxonomy_nodes",
  access: "write",
  toolset: "events",
  op: "POST /taxonomy/proposals",
  preview: (a) =>
    `propose ${Array.isArray(a.nodes) ? a.nodes.length : 0} taxonomy node(s) for review by the platform owner`,
  description:
    "Propose up to 500 taxonomy nodes in one call (POST /taxonomy/proposals). Each node is parent " +
    "(an existing node id, or the derived id of an earlier node of the same call) and label (1 to " +
    "80 characters); never send an id, it is parent + '.' + the label as a lower-case slug. Each " +
    "node answers pending, duplicate (already in the tree or proposed) or rejected with an error " +
    "(unknown parent, a sensitive label, a half-life out of range). The platform owner decides " +
    "within reviewTargetDays (5) business days; list_taxonomy_proposals shows the state.",
  inputSchema: obj(
    {
      orgId: S.org,
      nodes: {
        type: "array",
        minItems: 1,
        maxItems: 500,
        items: obj(
          {
            parent: S.str,
            label: { type: "string", maxLength: 80 },
            halfLifeDays: { type: "integer", minimum: 1, maximum: 3650 },
          },
          ["parent", "label"],
        ),
      },
    },
    ["nodes"],
  ),
  run: (a, c) => mgmt(c, `/taxonomy/proposals?${orgQuery(orgOf(a, c))}`, post({ nodes: a.nodes })),
};
