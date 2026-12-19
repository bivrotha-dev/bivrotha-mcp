import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: config as code (DX-75). */
export const tool: Tool = {
  name: "config_state",
  access: "read",
  toolset: "config",
  op: "GET /config/state",
  description:
    "The resources a config file manages (GET /config/state): per kind and name the digest of " +
    "what the last apply wrote, whether it is locked against dashboard edits, the source and " +
    "who applied it when. config_plan checks a change against the org's approval policy.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/config/state?${orgQuery(orgOf(a, c))}`),
};
