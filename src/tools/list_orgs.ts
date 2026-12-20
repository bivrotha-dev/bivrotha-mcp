import { mgmt, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_orgs",
  access: "read",
  toolset: "core",
  op: "GET /orgs",
  description: "List the orgs this token can see.",
  inputSchema: obj({}),
  run: (_a, c) => mgmt(c, "/orgs"),
};
