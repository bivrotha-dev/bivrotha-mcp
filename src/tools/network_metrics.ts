import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network.md#proposing-a-benchmark-metric). */
export const tool: Tool = {
  name: "network_metrics",
  access: "read",
  toolset: "config",
  op: "GET /network-insights/metrics",
  description:
    "The org's benchmark metric proposals with their status (pending, approved, rejected) and the reviewer's note, and the metrics the network computes: the built-in ones and the approved shared ones with their definitions.",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/network-insights/metrics?${orgQuery(orgOf(a, c), {})}`),
};
