import { edge, obj, post, S, uuidv7 } from "./_lib.ts";
import type { Args, Tool } from "./_types.ts";

const EFFECTS = ["all", "profile_only", "none"];

/** One row of the call as the envelope the edge reads (protojson names, short purpose names). */
function envelope(row: unknown, at: number): Record<string, unknown> {
  const r = (row ?? {}) as Record<string, unknown>;
  const where = `events[${at}]`;
  if (typeof r.event !== "string" || !r.event) throw new Error(`${where}.event is required`);
  if (typeof r.occurredAt !== "string" || Number.isNaN(Date.parse(r.occurredAt)))
    throw new Error(`${where}.occurredAt must be an RFC 3339 timestamp`);
  const account = typeof r.accountId === "string" && r.accountId ? r.accountId : undefined;
  const anon = typeof r.anonymousId === "string" && r.anonymousId ? r.anonymousId : undefined;
  if (!account && !anon) throw new Error(`${where} needs accountId or anonymousId`);
  if (r.effects !== undefined && !EFFECTS.includes(String(r.effects)))
    throw new Error(`${where}.effects must be all, profile_only or none`);
  return {
    eventId: typeof r.eventId === "string" && r.eventId ? r.eventId : uuidv7(),
    eventName: r.event,
    occurredAt: r.occurredAt,
    subject: {
      ...(anon ? { propertyIdScoped: anon } : {}),
      ...(account ? { accountId: account } : {}),
    },
    purposes: (Array.isArray(r.purposes) && r.purposes.length ? r.purposes : ["analytics"]).map(
      (p) => `PURPOSE_${String(p).toUpperCase()}`,
    ),
    attributes: r.props ?? {},
    ...(r.effects !== undefined ? { effects: r.effects } : {}),
  };
}

/** The query of the call: effects, dry run, label, atomic and which receipts to return. */
function query(a: Args): string {
  const q = new URLSearchParams();
  if (a.atomic === true) q.set("atomic", "1");
  if (typeof a.effects === "string" && a.effects) {
    if (!EFFECTS.includes(a.effects)) throw new Error("effects must be all, profile_only or none");
    q.set("effects", a.effects);
  }
  if (a.dryRun === true) q.set("dryRun", "1");
  if (typeof a.importId === "string" && a.importId) q.set("importId", a.importId);
  q.set("receipts", a.receipts === "all" ? "all" : "errors");
  return `?${q.toString()}`;
}

/** Group: events. */
export const tool: Tool = {
  name: "import_events",
  access: "write",
  toolset: "events",
  op: "POST /v1/import",
  edge: true,
  // A dry run stores nothing; a real run that opts in to effects acts like live traffic.
  sensitiveWhen: (a) => a.dryRun !== true && a.effects === "all",
  preview: (a) =>
    `Import ${Array.isArray(a.events) ? a.events.length : 0} historical events with effects all: ` +
    "they start journeys, send audience webhooks and reach destinations like live events. " +
    "Without effects they only update profiles, audiences and analytics. Run with dryRun: true first.",
  description:
    "POST /v1/import: import up to 1000 historical events (each {event, occurredAt, accountId or " +
    "anonymousId, props?, eventId?, purposes?, effects?}, up to 395 days old) with their real " +
    "timestamps; needs the server key. By default an import updates profiles, traits, audiences and " +
    "analytics and sends nothing: no journey step, audience or profile webhook, destination " +
    "delivery. effects: all makes the run behave like live traffic (confirmation needed), none " +
    "stores and counts it only; a row's own effects wins. dryRun: true checks every row and stores " +
    "nothing. importId labels the run (stamped on each event as provenance.importId, at most 256 " +
    "characters). One bad row does not stop the others: the answer counts accepted, quarantined, " +
    "duplicate and rejected rows and, with receipts: errors (default), lists only the rows that were " +
    "not accepted, each with its index and the fields that are wrong; receipts: all lists every row. " +
    "atomic: true stores nothing when any row is rejected. Send a re-run with the same eventIds " +
    "and every row comes back duplicate.",
  inputSchema: obj(
    {
      events: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: obj(
          {
            event: S.str,
            occurredAt: { type: "string", format: "date-time" },
            accountId: S.str,
            anonymousId: S.str,
            props: { type: "object" },
            eventId: { type: "string", description: "Keep it stable so a re-run is a duplicate" },
            purposes: {
              type: "array",
              items: { type: "string" },
              description: "Default analytics",
            },
            effects: { type: "string", enum: EFFECTS, description: "This row's own effects" },
          },
          ["event", "occurredAt"],
        ),
      },
      effects: {
        type: "string",
        enum: EFFECTS,
        description: "What the rows without their own effects may trigger; default profile_only",
      },
      dryRun: { type: "boolean", description: "Check every row and store nothing" },
      importId: { type: "string", maxLength: 256, description: "A label for this run" },
      atomic: { type: "boolean", description: "Store nothing when any row is rejected" },
      receipts: {
        type: "string",
        enum: ["all", "errors"],
        description: "errors (default): only the rows that were not accepted",
      },
    },
    ["events"],
  ),
  run: async (a, c) => {
    if (!Array.isArray(a.events) || a.events.length < 1 || a.events.length > 1000)
      throw new Error("events must hold 1 to 1000 rows");
    const events = a.events.map(envelope);
    return edge(c, `/v1/import${query(a)}`, post({ events }));
  },
};
