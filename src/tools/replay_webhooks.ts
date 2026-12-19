import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: webhooks. */
export const tool: Tool = {
  name: "replay_webhooks",
  access: "write",
  description:
    "Queue again what a webhook missed or failed to deliver in a time window (at most 30 days, 5000 deliveries per call). Event ids do not change, so receivers de-duplicate on x-bivrotha-delivery. Returns { queued, skipped, nextSince }; call again with since = nextSince when it is set.",
  inputSchema: obj(
    {
      orgId: S.org,
      webhookId: S.uuid,
      since: { type: "string", format: "date-time", description: "Start of the window" },
      until: { type: "string", format: "date-time", description: "End of the window; default now" },
      types: {
        ...strs,
        description: "Only these types (exact, prefix.* or *); default: the webhook's patterns",
      },
      status: {
        type: "string",
        enum: ["dead", "failed", "all"],
        description:
          "dead (default): deliveries that ran out of attempts and events that never got one; failed: also deliveries still retrying; all: also delivered ones",
      },
    },
    ["webhookId", "since"],
  ),
  run: (a, c) => {
    const until = opt(a, "until");
    const status = opt(a, "status");
    const types = Array.isArray(a.types) && a.types.length ? (a.types as string[]) : undefined;
    return mgmt(c, `/webhooks/${enc(str(a, "webhookId"))}/replay?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({
        since: str(a, "since"),
        ...(until && { until }),
        ...(types && { types }),
        ...(status && { status }),
      }),
    });
  },
};
