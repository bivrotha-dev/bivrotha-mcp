import { edge, obj, opt, post, S, str, testEnvelope, testFlag } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "send_test_event",
  access: "write",
  edge: true,
  description:
    "Send one test event through the edge (fresh UUID id, analytics purpose) to validate a schema and key. The edge normalises the event name to lower-case snake/dot case ('Order Completed' is stored as order_completed, with a name_normalised warning). Then call explain_event with the returned eventId.",
  inputSchema: obj(
    {
      event: S.str,
      props: { type: "object" },
      accountId: S.str,
      groupId: { type: "string", description: "The group (store, team, account) the event is about" },
      country: S.str,
      subdivision: S.str,
      gpc: { type: "boolean" },
      role: {
        type: "string",
        pattern: "^[a-z][a-z0-9_]{0,31}$",
        description: "context.role: who sent the event (for example buyer, seller, staff, support)",
      },
      forSelf: {
        type: "boolean",
        description: "context.forSelf: false when the person acts for someone else",
      },
      recipient: {
        type: "string",
        enum: ["partner", "children", "parents", "friends", "colleagues", "pets", "clients"],
        description: "context.recipient: who the event is for when forSelf is false",
      },
      wearer: {
        type: "string",
        pattern: "^[a-z0-9][a-z0-9_-]{0,31}$",
        description: "context.wearer: the id of a stored wearer the event is about",
      },
      test: testFlag,
    },
    ["event"],
  ),
  // A test event is sent by an agent (this server), not by a person, so it never counts as one.
  run: async (a, c) => {
    const env = testEnvelope(str(a, "event"), a.props, `mcp-test-${crypto.randomUUID()}`);
    if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
    if (a.groupId) (env as Record<string, unknown>).groupId = a.groupId;
    (env as Record<string, unknown>).actor = { kind: "agent", id: "mcp" };
    // CS-3, CS-4: where the person is and their GPC signal, for the region's consent default
    const country = str(a, "country");
    const where = {
      ...(country ? { country } : {}),
      ...(country && str(a, "subdivision") ? { subdivision: str(a, "subdivision") } : {}),
      ...(a.gpc === true ? { gpc: true } : {}),
      ...(opt(a, "role") ? { role: opt(a, "role") } : {}),
      ...(typeof a.forSelf === "boolean" ? { forSelf: a.forSelf } : {}),
      ...(opt(a, "recipient") ? { recipient: opt(a, "recipient") } : {}),
      ...(opt(a, "wearer") ? { wearer: opt(a, "wearer") } : {}),
    };
    if (Object.keys(where).length) (env as Record<string, unknown>).context = where;
    const r = await edge(c, "/v1/events", post(env), a.test === true);
    return { eventId: env.eventId, response: r };
  },
};
