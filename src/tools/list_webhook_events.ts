import { mgmt, obj, opt } from "./_lib.ts";
import type { Tool } from "./_types.ts";

interface MgmtEvent {
  type: string;
  summary: string;
  description: string;
  detail: string[];
  since: string;
  automatic: boolean;
  deprecated: boolean;
}

/** Group: webhooks. */
export const tool: Tool = {
  name: "list_webhook_events",
  access: "read",
  toolset: "config",
  op: "GET /webhooks/events",
  description:
    "List the management events a webhook subscription can name (`events` of a webhook): flag.kill, flag.guardrail_breach, experiment.rollback, experiment.decision_change, journey.pause, audience.size_below_min, prediction.drift and every other audit action, with when each is sent and the keys of its `detail`. Use it to set up on-call alerts; pass `prefix` (e.g. `flag.`) to narrow the list. `list_webhook_event_types` adds sample bodies and JSON Schemas.",
  inputSchema: obj({
    prefix: { type: "string", description: "Only types starting with this, e.g. `experiment.`" },
    automatic: {
      type: "boolean",
      description: "true: only events the platform can raise itself (guardrails, alerts job)",
    },
  }),
  run: async (a, c) => {
    const r = (await mgmt(c, "/webhooks/events")) as { items?: MgmtEvent[] };
    const prefix = opt(a, "prefix");
    return {
      items: (r.items ?? []).filter(
        (e) =>
          (!prefix || e.type.startsWith(prefix)) && (a.automatic !== true || e.automatic === true),
      ),
    };
  },
};
