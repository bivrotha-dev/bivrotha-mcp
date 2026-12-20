import { mgmt, obj, opt, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (toolset core). */
export const tool: Tool = {
  name: "reset_sandbox",
  access: "sensitive",
  toolset: "config",
  op: "POST /agents/sandbox/reset",
  destructive: true,
  preview: (a) =>
    `Remove everything in the seeded sandbox${a.orgId ? ` ${String(a.orgId)}` : ""} (events, profiles, ` +
    `catalog, audiences, flags, experiments, schemas) and seed it again${a.seed ? ` with the ${String(a.seed)} dataset` : ""}.`,
  description:
    "Reset a seeded sandbox (POST /agents/sandbox/reset): all of its data is removed and the dataset " +
    "is seeded again in the background; poll sandbox_status until ready. seed switches dataset " +
    "(commerce or saas). Only works on an org created with a seed (403 not_a_sandbox otherwise); " +
    "409 seed_running while a seed is under way. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({
    orgId: S.org,
    seed: { type: "string", enum: ["commerce", "saas"] },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const orgId = opt(a, "orgId") ?? c.orgId;
    const seed = opt(a, "seed");
    return mgmt(
      c,
      "/agents/sandbox/reset",
      post({ ...(orgId && { orgId }), ...(seed && { seed }) }),
    );
  },
};
