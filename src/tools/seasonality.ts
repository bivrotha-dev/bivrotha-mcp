import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics. */
export const tool: Tool = {
  name: "seasonality",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/seasonality",
  description:
    "The seasonal index of a taxonomy node by week of the year (GET /analytics/seasonality): 1 is an average week, 2 twice as busy. The org's own index needs 52 weeks of events; otherwise an org that granted the benchmark contribution consent can read the network's (50 or more orgs, noised). Answers {available:false, reason} with needs_52_weeks, network_consent_required or below_floor when there is none; source=network without the consent is 403 consent_required.",
  inputSchema: obj(
    {
      orgId: S.org,
      node: {
        type: "string",
        description: "A public taxonomy node id, e.g. commerce.fashion.outerwear",
      },
      kind: { type: "string", enum: ["all", "view", "save", "search", "sale"], default: "all" },
      source: { type: "string", enum: ["auto", "own", "network"], default: "auto" },
    },
    ["node"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/analytics/seasonality?${orgQuery(orgOf(a, c), {
        node: opt(a, "node"),
        grain: "week",
        kind: opt(a, "kind"),
        source: opt(a, "source"),
      })}`,
    ),
};
