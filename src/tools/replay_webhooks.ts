import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: webhooks. */
export const tool: Tool = {
  name: "replay_webhooks",
  access: "write",
  toolset: "config",
  op: "POST /webhooks/{id}/replay",
  description:
    "Queue again what a webhook missed or failed to deliver, by time window (since; at most 30 days, 5000 deliveries per call) or by audit position (afterSeq: every audit entry after that seq, up to limit, default 1000, for a receiver that kept the last seq it saw). Event ids do not change, so receivers de-duplicate on x-bivrotha-delivery; audit entries also carry seq, which is the safer key. Returns { queued, skipped, nextSince, lastSeq }; call again with since = nextSince, or afterSeq = lastSeq, when it is set.",
  inputSchema: obj(
    {
      orgId: S.org,
      webhookId: S.uuid,
      since: { type: "string", format: "date-time", description: "Start of the window" },
      afterSeq: {
        type: "integer",
        minimum: 0,
        description: "Replay audit entries after this seq instead of a time window",
      },
      limit: { type: "integer", minimum: 1, maximum: 10000, description: "With afterSeq only" },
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
    ["webhookId"],
  ),
  run: (a, c) => {
    const until = opt(a, "until");
    const status = opt(a, "status");
    const types = Array.isArray(a.types) && a.types.length ? (a.types as string[]) : undefined;
    const since = opt(a, "since");
    if (!since === (a.afterSeq === undefined))
      throw new Error("give exactly one of since and afterSeq");
    return mgmt(c, `/webhooks/${enc(str(a, "webhookId"))}/replay?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({
        ...(since && { since }),
        ...(a.afterSeq !== undefined && { afterSeq: a.afterSeq }),
        ...(a.limit !== undefined && { limit: a.limit }),
        ...(until && { until }),
        ...(types && { types }),
        ...(status && { status }),
      }),
    });
  },
};
