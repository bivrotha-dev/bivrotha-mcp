import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: catalogs of actions (MK-20). */
export const tool: Tool = {
  name: "list_catalog_actions",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/actions",
  description:
    "The actions of a catalog of kind `actions` with their goal, eligibleWhen, doneWhen and the lift the daily job measured: how much more often the people who took the action reached its goal than similar people who did not (ratio with a 95% interval lo..hi, and takers). The numbers are null below 50 takers. Observational: people who take an action differ from those who do not, so it is not a promise; the slot experiment is the causal check.",
  inputSchema: obj({ orgId: S.org, catalog: S.str }, ["catalog"]),
  run: (a, c) =>
    mgmt(c, `/catalogs/actions?${orgQuery(orgOf(a, c), { catalog: String(a.catalog) })}`),
};
