import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: transformations (IN-60). */
export const tool: Tool = {
  name: "replay_transformation_failures",
  access: "write",
  toolset: "events",
  op: "POST /transformations/{id}/failures/replay",
  description:
    "Put the events of failed transformation runs back on the intake queue " +
    "(POST /transformations/{name}/failures/replay), so they run through the chain again. Do it " +
    "after the fix is active. ids are failure ids from transformation_failures (up to 1000). The " +
    "answer says how many were queued, which ids are not failures of this transformation and which " +
    "events are no longer queued.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "The transformation's name" },
      ids: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 1000 },
    },
    ["name", "ids"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/transformations/${enc(str(a, "name"))}/failures/replay?${orgQuery(orgOf(a, c))}`,
      { method: "POST", body: JSON.stringify({ ids: a.ids }) },
    ),
};
