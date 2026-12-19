import { edge, obj, post, S, str, testEnvelope } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "send_test_event",
  access: "write",
  edge: true,
  description:
    "Send one test event through the edge (fresh UUID id, analytics purpose) to validate a schema and key. Then call explain_event with the returned eventId. dedupeKey (1 to 256 characters) makes the event a natural-key send: a later event of the same name with the same key is a duplicate of this one. The response carries replayed, payloadMismatches and, on a duplicate, duplicateOf, firstReceivedAt and payloadMatches as the edge answered.",
  inputSchema: obj(
    { event: S.str, props: { type: "object" }, accountId: S.str, dedupeKey: S.str },
    ["event"],
  ),
  run: async (a, c) => {
    const env = testEnvelope(str(a, "event"), a.props, `mcp-test-${crypto.randomUUID()}`);
    if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
    if (a.dedupeKey) (env as Record<string, unknown>).dedupeKey = str(a, "dedupeKey");
    const r = await edge(c, "/v1/events", post(env));
    return { eventId: env.eventId, response: r };
  },
};
