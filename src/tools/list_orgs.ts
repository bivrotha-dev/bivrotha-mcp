import { mgmt, obj } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_orgs",
  access: "read",
  description: "List the orgs this token can see.",
  inputSchema: obj({}),
  run: (_a, c) => mgmt(c, "/orgs"),
};
