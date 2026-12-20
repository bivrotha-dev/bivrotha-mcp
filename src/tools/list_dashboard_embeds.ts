import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (OP-103). */
export const tool: Tool = {
  name: "list_dashboard_embeds",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/embeds",
  description:
    "The live scoped embeds of dashboards (GET /analytics/embeds): the property or property group " +
    "each is held to, the origins that may frame it and its expiry; never a token. It changes " +
    "nothing. Needs data.export.",
  inputSchema: obj({
    orgId: S.org,
    dashboardId: {
      type: "string",
      format: "uuid",
      description: "Only the embeds of this dashboard",
    },
  }),
  run: (a, c) =>
    mgmt(c, `/analytics/embeds?${orgQuery(orgOf(a, c), { dashboardId: opt(a, "dashboardId") })}`),
};
