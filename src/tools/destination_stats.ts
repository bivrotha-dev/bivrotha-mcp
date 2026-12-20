import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations. */
export const tool: Tool = {
  name: "destination_stats",
  access: "read",
  toolset: "config",
  op: "GET /destinations/{id}/stats",
  description:
    "Delivery statistics of one destination (GET /destinations/{id}/stats): per UTC day the events " +
    "sent, failed, retried, skipped by consent, filtered and disabled, the reason codes behind them, " +
    "p50 and p95 duration of the sent ones, and the queue lag. Use it to see whether a destination " +
    "is healthy and why events were not sent.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", description: "Destination id" },
      days: { type: "integer", minimum: 1, maximum: 90, description: "UTC days, default 7" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/stats?${orgQuery(orgOf(a, c), {
        days: a.days === undefined ? undefined : String(a.days),
      })}`,
    ),
};
