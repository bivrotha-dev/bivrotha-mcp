import { eventIdFrom } from "./_event_id.ts";
import { obj, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "event_id_from",
  access: "read",
  toolset: "events",
  output: OUT.event_id_from,
  description:
    "The deterministic event id every Bivrotha SDK derives from the same facts (a UUIDv5 of the namespace and parts, EV-18). Send it as eventId from every system that reports the fact (an order seen by a webhook, a poller and an email parser) and only the first is stored; the rest come back duplicate. Nothing is sent.",
  inputSchema: obj(
    { namespace: S.str, parts: { type: "array", items: { type: "string" }, minItems: 1 } },
    ["namespace", "parts"],
  ),
  run: async (a) => {
    const parts = a.parts;
    if (!Array.isArray(parts) || !parts.length || parts.some((p) => typeof p !== "string"))
      throw new Error("parts must be a non-empty array of strings");
    if (typeof a.namespace !== "string" || !a.namespace)
      throw new Error("namespace must be a non-empty string");
    return { eventId: eventIdFrom(a.namespace, ...(parts as string[])) };
  },
};
