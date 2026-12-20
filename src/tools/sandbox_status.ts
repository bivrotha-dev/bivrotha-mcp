import { mgmt, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (toolset core). */
export const tool: Tool = {
  name: "sandbox_status",
  access: "read",
  toolset: "config",
  op: "GET /agents/sandbox",
  description:
    "The seed of a seeded sandbox (GET /agents/sandbox): dataset (commerce or saas), status " +
    "(running, ready, failed, retired), the counts it holds now and what a finished seed holds " +
    "(2000 events, 300 profiles, 200 catalog items, 4 audiences, 3 flags). orgId defaults to the " +
    "sandbox this token is bound to. Poll it after creating a sandbox with a seed until status is " +
    "ready; 404 not_a_seeded_sandbox for an empty sandbox or any other org.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => {
    const org = opt(a, "orgId") ?? c.orgId;
    return mgmt(c, `/agents/sandbox${org ? `?orgId=${encodeURIComponent(org)}` : ""}`);
  },
};
