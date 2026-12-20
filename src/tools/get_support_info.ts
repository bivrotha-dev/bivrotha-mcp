import { call, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_support_info",
  access: "read",
  toolset: "billing",
  op: "GET /support",
  description:
    "How to reach Bivrotha support: the address, the hours, severities S1 to S4 and the first-response " +
    "target of every plan (GET /support; public). With a token and an org it also gives the org's plan, " +
    "its targets and, on Enterprise, the named contact and shared channel. Use report_problem to send a ticket.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => {
    const org = opt(a, "orgId") ?? c.orgId;
    // public route: it works without a token; with both, the org's own terms are added
    if (!c.token || !org) return call(c, `${c.apiUrl}/api/v1/support`, {});
    return call(c, `${c.apiUrl}/api/v1/support?orgId=${encodeURIComponent(org)}`, {
      headers: { authorization: `Bearer ${c.token}` },
    });
  },
};
