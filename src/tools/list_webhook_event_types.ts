import { mgmt, obj, opt } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

interface EventType {
  type: string;
  family: string;
  summary: string;
  since: string;
  deprecated: boolean;
  successor?: string;
}

/** Group: webhooks. */
export const tool: Tool = {
  name: "list_webhook_event_types",
  access: "read",
  toolset: "config",
  output: OUT.list_webhook_event_types,
  description:
    "List every webhook event type the platform sends (data, management, alert, incident, journey). Returns type, family, summary and since; pass `type` for one type's full entry with its JSON Schema and a sample body.",
  inputSchema: obj({
    family: {
      type: "string",
      enum: ["data", "management", "alert", "incident", "journey"],
      description: "Only this family",
    },
    type: { type: "string", description: "One type, with schema and sample body" },
  }),
  run: async (a, c) => {
    const r = (await mgmt(c, "/webhooks/event-types")) as { items?: EventType[] };
    const items = r.items ?? [];
    const type = opt(a, "type");
    if (type) {
      const hit = items.find((t) => t.type === type);
      if (!hit) throw new Error(`unknown webhook event type ${type}`);
      return hit;
    }
    const family = opt(a, "family");
    return {
      items: items
        .filter((t) => !family || t.family === family)
        .map((t) => ({
          type: t.type,
          family: t.family,
          summary: t.summary,
          since: t.since,
          ...(t.deprecated && { deprecated: true, successor: t.successor }),
        })),
    };
  },
};
