import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (AJ-83). */
export const tool: Tool = {
  name: "archive_experiment",
  access: "write",
  toolset: "analytics",
  op: "POST /experiments/{id}/archive",
  description:
    "Archive a stopped or rolled back experiment (POST /experiments/{id}/archive): it leaves " +
    "the list (experiments listed with archived=true still show it) and keeps its result. A " +
    "running or paused experiment cannot be archived (409).",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/archive?${orgQuery(orgOf(a, c))}`,
      { method: "POST" },
    ),
};
