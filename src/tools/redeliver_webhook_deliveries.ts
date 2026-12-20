import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks (OP-86). */
export const tool: Tool = {
  name: "redeliver_webhook_deliveries",
  access: "write",
  toolset: "config",
  op: "POST /webhooks/{id}/deliveries/redeliver",
  description:
    "Send many deliveries of a management webhook again after an outage: every delivery created since `since` (until `until`, default now; at most 30 days) with the status (default dead), as new deliveries with the same event ids and x-bivrotha-redelivery: true, oldest first, at most 1000 per call. Returns { queued, nextSince }; call again with since = nextSince when it is set. Fails with conflict while the webhook is disabled; a 2xx from test_webhook or enabled: true switches it on first.",
  inputSchema: obj(
    {
      orgId: S.org,
      webhookId: S.uuid,
      since: { type: "string", format: "date-time", description: "Start of the window" },
      until: { type: "string", format: "date-time", description: "End of the window; default now" },
      status: {
        type: "string",
        enum: ["dead", "held", "done"],
        description:
          "dead (default): ran out of attempts; held: queued while disabled; done: delivered",
      },
    },
    ["webhookId", "since"],
  ),
  run: (a, c) => {
    const until = opt(a, "until");
    const status = opt(a, "status");
    return mgmt(
      c,
      `/webhooks/${enc(str(a, "webhookId"))}/deliveries/redeliver?${orgQuery(orgOf(a, c))}`,
      {
        method: "POST",
        body: JSON.stringify({
          since: str(a, "since"),
          ...(until && { until }),
          ...(status && { status }),
        }),
      },
    );
  },
};
