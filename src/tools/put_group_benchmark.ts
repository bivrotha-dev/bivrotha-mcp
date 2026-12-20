import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "put_group_benchmark",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/groups/benchmarks",
  preview: (a) =>
    `rank the ${String(a.kind)} groups on ${String(a.metric)} as ${String(a.name)} (floor ${String(a.minGroups ?? 20)} groups)`,
  description:
    "Define or replace a benchmark between the groups of one kind (PUT /profiles/groups/benchmarks; audiences.manage). Once a day the engine stores each cohort's quartiles and each group's percentile. A cohort under minGroups (5..10000, default 20) has no quartiles and no percentile. With exact quartiles and a small floor a group can learn about its peers by differencing day over day: keep the floor at 20 or more, or set epsilon (noise; each group then sees only its quartile band).",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      kind: { type: "string", description: "The group kind, for example store" },
      metric: {
        type: "string",
        description: "A group computed trait, or trait.<key> for a numeric group trait",
      },
      cohortBy: { type: "array", maxItems: 3, items: { type: "string" } },
      minGroups: { type: "integer", minimum: 5, maximum: 10000 },
      epsilon: { type: ["number", "null"], exclusiveMinimum: 0 },
      higherIsBetter: { type: "boolean" },
    },
    ["name", "kind", "metric"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/profiles/groups/benchmarks?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
