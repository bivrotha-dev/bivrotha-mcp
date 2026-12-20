import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (AJ-83). */
export const tool: Tool = {
  name: "clone_experiment",
  access: "write",
  toolset: "analytics",
  op: "POST /experiments/{id}/clone",
  description:
    "Copy an experiment into a new draft (POST /experiments/{id}/clone) with the same design and " +
    "a name suffixed (2). Use it to run an experiment again: a stopped experiment cannot be " +
    "started again. The planned end is not copied.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/clone?${orgQuery(orgOf(a, c))}`,
      { method: "POST" },
    ),
};
