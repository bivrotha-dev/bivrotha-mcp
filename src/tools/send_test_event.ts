import { edge, obj, opt, post, S, str, testEnvelope, testFlag } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "send_test_event",
  access: "write",
  toolset: "events",
  output: OUT.send_test_event,
  openWorld: true,
  edge: true,
  description:
    "Send one test event through the edge (fresh UUID id, analytics purpose) to validate a schema and key. The edge normalises the event name to lower-case snake/dot case ('Order Completed' is stored as order_completed, with a name_normalised warning). Then call explain_event with the returned eventId. dedupeKey (1 to 256 characters) makes the event a natural-key send: a later event of the same name with the same key is a duplicate of this one. The response carries replayed, payloadMismatches and, on a duplicate, duplicateOf, firstReceivedAt and payloadMatches as the edge answered.",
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
      dedupeKey: S.str,
      eventId: {
        ...S.uuid,
        description:
          "Send under this id instead of a fresh one (needed to send a revision of an earlier event)",
      },
      revision: {
        type: "integer",
        minimum: 1,
        maximum: 4294967295,
        description:
          "Your version number of this event (MK-67). Send the same eventId again with a higher revision to correct the stored event (the receipt says revised); a revision at or below the stored one is dropped as stale_revision. Needs eventId.",
      },
      groupId: {
        type: "string",
        description: "The group (store, team, account) the event is about",
      },
      groupSubject: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description:
          "Send the event about a group and no person: the group is the whole subject (subject.groupId, for example store:981). Server credentials only; it builds no profile and never counts as a person. Only the analytics and security purposes apply. Leave out accountId and groupId.",
      },
      groups: {
        type: "object",
        description:
          "Every group the event is about, one per kind: {store: '981', business: '12'}. At most 8 kinds (a lower-case word each); an id is 1 to 256 characters. Analytics group by group:<kind>.",
        maxProperties: 8,
        propertyNames: { pattern: "^[a-z][a-z0-9_]{0,31}$" },
        additionalProperties: { type: "string", minLength: 1, maxLength: 256 },
      },
      parties: {
        type: "array",
        minItems: 1,
        maxItems: 4,
        description:
          "The other people the event is about (MK-63), each {role, subject}: an order's seller and buyer. The event stays one event; consent is checked per party, and each party's profile, audiences and journeys see it. Money (revenue) is the buyer's copy and gmv the seller's. One party per role. Without accountId the first party is the event's subject. Server credentials only.",
        items: {
          type: "object",
          required: ["role", "subject"],
          additionalProperties: false,
          properties: {
            role: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
            subject: {
              type: "object",
              minProperties: 1,
              additionalProperties: false,
              properties: {
                accountId: { type: "string", minLength: 1, maxLength: 256 },
                propertyIdScoped: { type: "string", minLength: 1, maxLength: 256 },
              },
            },
            groupId: { type: "string", minLength: 1, maxLength: 256 },
          },
        },
      },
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
    if (a.revision !== undefined) {
      if (!opt(a, "eventId")) throw new Error("revision needs the eventId of the event it revises");
      const rev = a.revision as number;
      if (!Number.isInteger(rev) || rev < 1 || rev > 4294967295)
        throw new Error("revision is a whole number from 1 to 4294967295");
      (env as Record<string, unknown>).revision = a.revision;
    }
    if (opt(a, "eventId")) (env as Record<string, unknown>).eventId = opt(a, "eventId");
    if (a.groupSubject !== undefined) {
      if (a.accountId || a.groupId)
        throw new Error("groupSubject is the whole subject: leave out accountId and groupId");
      (env as Record<string, unknown>).subject = { groupId: str(a, "groupSubject") };
    }
    if (a.parties !== undefined) {
      if (a.groupSubject !== undefined)
        throw new Error("parties and groupSubject cannot be sent together");
      const roles = (a.parties as { role?: unknown }[]).map((p) => p?.role);
      if (roles.some((r) => typeof r !== "string" || !/^[a-z][a-z0-9_]{0,31}$/.test(r)))
        throw new Error(
          "a party role is a lower-case letter followed by up to 31 lower-case letters, digits or _",
        );
      if (new Set(roles).size !== roles.length) throw new Error("one party per role");
      (env as Record<string, unknown>).parties = a.parties;
      // the edge takes the first party's subject unless the event names its own (one of the parties)
      (env as Record<string, unknown>).subject = {};
    }
    if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
    if (a.seq !== undefined) {
      if (!/^\d{1,19}$/.test(String(a.seq)) || typeof a.seq === "boolean")
        throw new Error("seq must be a non-negative whole number");
      (env as Record<string, unknown>).seq = a.seq;
    }
    if (a.dedupeKey) (env as Record<string, unknown>).dedupeKey = str(a, "dedupeKey");
    if (a.groupId) (env as Record<string, unknown>).groupId = a.groupId;
    if (a.groups !== undefined) (env as Record<string, unknown>).groups = a.groups;
    (env as Record<string, unknown>).actor = { kind: "agent", id: "mcp" };
    // CS-3, CS-4: where the person is and their GPC signal, for the region's consent default
    const country = opt(a, "country");
    const where = {
      ...(country ? { country } : {}),
      ...(country && opt(a, "subdivision") ? { subdivision: opt(a, "subdivision") } : {}),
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
