import { edge, obj, post, S, str, testEnvelope } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "send_test_event",
  access: "write",
  edge: true,
  description:
    "Send one test event through the edge (fresh UUID id, analytics purpose) to validate a schema and key. Then call explain_event with the returned eventId.",
  inputSchema: obj(
    {
      event: S.str,
      props: { type: "object" },
      accountId: S.str,
      seq: {
        type: ["integer", "string"],
        description:
          "Your sequence number for this event within one subject (a non-negative whole number; a decimal string beyond 2^53). When two writes of one trait carry one, the higher wins whatever their occurredAt. Omit it to order by occurredAt.",
      },
    },
    ["event"],
  ),
  run: async (a, c) => {
    const env = testEnvelope(str(a, "event"), a.props, `mcp-test-${crypto.randomUUID()}`);
    if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
    if (a.seq !== undefined) {
      if (!/^\d{1,19}$/.test(String(a.seq)) || typeof a.seq === "boolean")
        throw new Error("seq must be a non-negative whole number");
      (env as Record<string, unknown>).seq = a.seq;
    }
    const r = await edge(c, "/v1/events", post(env));
    return { eventId: env.eventId, response: r };
  },
};
