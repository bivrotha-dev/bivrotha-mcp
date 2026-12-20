import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-23). */
export const tool: Tool = {
  name: "list_scores",
  access: "read",
  toolset: "people",
  op: "GET /scores",
  description:
    "The scores of the org defined by a formula (GET /scores): each with its weighted terms, its bands and how many profiles sit in each band. " +
    "A profile returns the score as `predicted.<name>` and its band as `predicted_band.<name>`; audiences read both.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/scores?${orgQuery(orgOf(a, c))}`),
};
