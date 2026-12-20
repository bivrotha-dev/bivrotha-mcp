import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_stats",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/{id}/stats",
  description:
    "Per-step outcomes of a journey (GET /journeys/{id}/stats): how many subjects entered, are " +
    "waiting, passed, were suppressed by consent or frequency, or exited at each step. With goal " +
    "(an event name) it adds treatment against holdout and the conversion of each step.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      goal: { ...S.str, description: "An event name: adds treatment vs holdout conversion" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/stats?${orgQuery(orgOf(a, c), { goal: opt(a, "goal") })}`,
    ),
};
