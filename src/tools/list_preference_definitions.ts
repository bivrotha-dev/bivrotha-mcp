import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PF-118). */
export const tool: Tool = {
  name: "list_preference_definitions",
  access: "read",
  toolset: "people",
  op: "GET /preferences/definitions",
  description:
    "The preference vocabulary of the org (GET /preferences/definitions): the standard keys and the org's custom keys, each with its type, allowed values and the item field it ranks recommendations by, if any. Read it before put_preference_definition.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/preferences/definitions?${orgQuery(orgOf(a, c))}`),
};
