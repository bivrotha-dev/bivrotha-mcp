import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (AJ-83). */
export const tool: Tool = {
  name: "unarchive_experiment",
  access: "write",
  toolset: "analytics",
  op: "POST /experiments/{id}/unarchive",
  description:
    "List an archived experiment again (POST /experiments/{id}/unarchive).",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/unarchive?${orgQuery(orgOf(a, c))}`,
      { method: "POST" },
    ),
};
