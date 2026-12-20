import { enc, mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: clean rooms (docs/network.md#collaborations). */
export const tool: Tool = {
  name: "run_collaboration",
  access: "write",
  toolset: "config",
  op: "POST /collaborations/{id}/runs",
  description:
    "Run the agreed template of an active collaboration (clean room). A real run spends privacy budget (1 of 10 per run) and is allowed when any party has the cleanroom plan feature (402 plan_required otherwise). dryRun: true works on any plan with collaborations (wouldRun is false when no party has the cleanroom feature) and answers what the run would do and writes nothing: {wouldRun, blockedReason, budget: {limit, used, cost, remainingAfter}, wouldSuppress, kMin}; at most 5 a day per agreement across all its parties. sandbox: true runs over synthetic parties on any plan with collaborations, spends nothing and answers sample: true with an empty ja_sample_ audience. A secure_match or lookalike result answers jointAudienceId (ja_...), which GET /audiences/{id} reads and POST /audiences/{id}/destinations activates. Needs collab.approve.",
  inputSchema: obj(
    {
      orgId: S.org,
      collaborationId: S.uuid,
      dryRun: { type: "boolean", description: "Estimate the run; write nothing, spend nothing" },
      sandbox: {
        type: "boolean",
        description: "Run over synthetic parties (any plan with collaborations)",
      },
    },
    ["collaborationId"],
  ),
  run: (a, c) => {
    if (a.dryRun === true && a.sandbox === true)
      throw new Error("dryRun and sandbox are exclusive: choose one");
    return mgmt(
      c,
      `/collaborations/${enc(String(a.collaborationId))}/runs?${orgQuery(orgOf(a, c), {
        ...(a.dryRun === true ? { dryRun: "1" } : {}),
        ...(a.sandbox === true ? { sandbox: "1" } : {}),
      })}`,
      post({}),
    );
  },
};
