import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "list_predictions",
  access: "read",
  toolset: "people",
  op: "GET /predictions",
  description:
    "The active predictive models of the org (GET /predictions), each with its model card: target, AUC, calibration, top factors and warnings. Audiences read a score as predicted.<name>; get_prediction_score reads one person's score.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/predictions?${orgQuery(orgOf(a, c))}`),
};
