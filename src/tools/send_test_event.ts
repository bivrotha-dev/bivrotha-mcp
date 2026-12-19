import { edge, obj, post, S, str, testEnvelope } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "send_test_event",
  access: "write",
  edge: true,
  description:
    "Send one test event through the edge (fresh UUID id, analytics purpose) to validate a schema and key. Then call explain_event with the returned eventId.",
  inputSchema: obj({ event: S.str, props: { type: "object" }, accountId: S.str }, ["event"]),
  // A test event is sent by an agent (this server), not by a person, so it never counts as one.
  run: async (a, c) => {
    const env = testEnvelope(str(a, "event"), a.props, `mcp-test-${crypto.randomUUID()}`);
    if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
    (env as Record<string, unknown>).actor = { kind: "agent", id: "mcp" };
    const r = await edge(c, "/v1/events", post(env));
    return { eventId: env.eventId, response: r };
  },
};
