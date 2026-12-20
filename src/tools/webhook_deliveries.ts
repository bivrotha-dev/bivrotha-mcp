import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks (DX-75). */
export const tool: Tool = {
  name: "webhook_deliveries",
  access: "read",
  toolset: "config",
  op: "GET /webhooks/{id}/deliveries",
  description:
    "The queued and past deliveries of one webhook, newest first (GET /webhooks/{id}/deliveries): " +
    "event type, status, attempts, the endpoint's last answer and the next retry. Page with " +
    "cursor; redeliver_webhook sends one again.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The webhook's id" },
      cursor: S.str,
      limit: { type: "integer", minimum: 1 },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/webhooks/${enc(str(a, "id"))}/deliveries?${orgQuery(orgOf(a, c), {
        cursor: opt(a, "cursor"),
        limit: num(a, "limit"),
      })}`,
    ),
};
