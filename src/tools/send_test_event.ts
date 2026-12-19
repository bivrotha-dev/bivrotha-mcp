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
      country: S.str,
      subdivision: S.str,
      gpc: { type: "boolean" },
    },
    ["event"],
  ),
  run: async (a, c) => {
    const env = testEnvelope(str(a, "event"), a.props, `mcp-test-${crypto.randomUUID()}`);
    if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
    // CS-3, CS-4: where the person is and their GPC signal, for the region's consent default
    const country = str(a, "country");
    const where = {
      ...(country ? { country } : {}),
      ...(country && str(a, "subdivision") ? { subdivision: str(a, "subdivision") } : {}),
      ...(a.gpc === true ? { gpc: true } : {}),
    };
    if (Object.keys(where).length) (env as Record<string, unknown>).context = where;
    const r = await edge(c, "/v1/events", post(env));
    return { eventId: env.eventId, response: r };
  },
};
