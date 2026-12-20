import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_group_benchmark",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups/benchmarks/results",
  description:
    "Where a group stands among the groups of its kind on a benchmark (GET /profiles/groups/benchmarks/results): its cohort, the cohort's quartiles, its own value and its percentile. status is ok, cohort_too_small (under the floor: no quartiles, no percentile), no_value or opted_out (the group's benchmarks trait is false). Without group, the cohorts of the day with their group counts (rounded down to a multiple of 5) and quartiles.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "The benchmark's name" },
      group: { type: "string", description: "A group id; omit for the cohorts of the day" },
      day: { type: "string", description: "YYYY-MM-DD; default the latest day computed" },
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/groups/benchmarks/results?${orgQuery(orgOf(a, c), {
        name: opt(a, "name"),
        group: opt(a, "group"),
        day: opt(a, "day"),
      })}`,
    ),
};
