import { mgmt, obj, post } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const volume = (what: string) => ({ type: "integer", minimum: 0, description: what });
const FIELDS = ["events", "profiles", "lookups", "cleanroomRuns"] as const;

/** Group: orientation. */
export const tool: Tool = {
  name: "estimate_cost",
  access: "read",
  toolset: "billing",
  op: "POST /billing/estimate",
  description:
    "What a month of the given volume costs on every plan, from the list prices (POST /billing/estimate): " +
    "`plans[]` has each plan's total with its lines (the fee and the overage per meter), `fits` (false when a " +
    "meter is past a quota the plan has no overage price for) and `exceeded`; Enterprise is by contract " +
    "(`totalUsd` null). `cheapest` is the plan with the lowest total among those the volume fits in. Nothing " +
    "is stored and nothing is changed.",
  inputSchema: obj({
    events: volume("Accepted events in the month."),
    profiles: volume("Active profiles in the month."),
    lookups: volume("Lookups and recommendations in the month."),
    cleanroomRuns: volume("Clean-room runs in the month."),
  }),
  run: (a, c) =>
    mgmt(
      c,
      "/billing/estimate",
      post(Object.fromEntries(FIELDS.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]))),
    ),
};
