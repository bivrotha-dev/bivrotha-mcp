/**
 * Result schemas of the tools that compose several calls or reshape an answer (DX-76), so no
 * single OpenAPI response describes them. Every other tool names its OpenAPI operation in `op`
 * and gets its schema from outputs.generated.ts (tools/sdk-gen/mcp-outputs.mjs). Objects stay
 * open (additionalProperties): an answer may grow a field without breaking a client that
 * validates it.
 */

type Schema = Record<string, unknown>;

const string = { type: "string" };
const boolean = { type: "boolean" };
const number = { type: "number" };
const nullable = (s: Schema) => ({ anyOf: [s, { type: "null" }] });
const array = (items: Schema) => ({ type: "array", items });
const open = (description?: string): Schema => ({
  type: "object",
  additionalProperties: true,
  ...(description ? { description } : {}),
});
const shape = (properties: Record<string, Schema>, required: string[] = []): Schema => ({
  type: "object",
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties: true,
});

const status = { enum: ["ok", "warn", "fail", "skip"] };
const check = shape({ name: string, status, detail: string }, ["name", "status", "detail"]);

/** One page of a list as the API returns it, or every page's items when all: true. */
const paged = shape({
  items: array(open()),
  total: number,
  complete: boolean,
  nextCursor: nullable(string),
});

const step = shape(
  { id: string, ok: nullable(boolean), manual: boolean, detail: string, fixUrl: string },
  ["id", "detail"],
);

export const OUT = {
  doctor: shape(
    {
      ok: boolean,
      checks: array(check),
      whoami: open("What the edge says about the key (GET /v1/whoami)"),
      knownIssues: nullable(array(open())),
      knownIssuesError: string,
    },
    ["ok", "checks"],
  ),
  explain_event: shape(
    {
      status: { type: "string", description: "accepted, rejected, not_found or the edge's status" },
      why: string,
      next: string,
      fate: open("The edge's account of the event (GET /v1/events/{id})"),
      event: open(),
      schema: { description: "The schema of the event name, 'no schema registered' or null" },
    },
    ["status"],
  ),
  event_fate: {
    type: "object",
    anyOf: [
      shape({ event: open("The fate: status, reason, purposes, warnings and timestamps") }),
      shape({ events: array(open()), nextCursor: nullable(string) }),
    ],
  },
  list_all: paged,
  list_versions: {
    type: "object",
    anyOf: [paged, shape({ version: number, value: open(), diff: open() })],
  },
  config_plan: shape(
    {
      managed: array(shape({ kind: string, name: string, digest: string, locked: boolean })),
      policy: shape({ requireApproval: boolean, sensitiveKinds: array(string) }),
      pendingApprovals: array(open()),
      needsApproval: array(shape({ op: string, kind: string, name: string, field: string })),
    },
    ["managed", "policy", "pendingApprovals", "needsApproval"],
  ),
  evaluate_flag: shape(
    {
      key: string,
      found: boolean,
      subject: string,
      variant: nullable(string),
      value: {},
      wouldExpose: boolean,
      purpose: string,
      bucketBy: string,
      personalizationConsent: boolean,
      segments: array(string),
      bucketId: nullable(string),
    },
    ["key", "found"],
  ),
  event_id_from: shape({ eventId: string }, ["eventId"]),
  explain_code: shape(
    {
      known: boolean,
      asked: string,
      code: string,
      action: string,
      retryable: boolean,
      fix: string,
      similar: array(open()),
    },
    ["known"],
  ),
  dry_run_event: shape({
    status: string,
    outcome: string,
    consent: open(),
    identity: { description: "What the event would do to identities, or why it is not shown" },
    mergesPeople: boolean,
    receipt: open("The edge's dry-run receipt"),
  }),
  send_test_event: shape({ eventId: string, response: open("The edge's receipt") }, ["eventId"]),
  retract_event: shape({
    id: string,
    retracted: boolean,
    status: string,
    replacedBy: string,
    recompute: open("What was rebuilt"),
    results: array(open("One retract result per id of a list call")),
  }),
  get_limits: shape({
    org: shape({ orgId: string, effective: open(), resources: open(), rateLimit: open() }),
  }),
  get_readiness: shape(
    { propertyId: string, ready: boolean, done: number, total: number, steps: array(step) },
    ["propertyId", "ready", "steps"],
  ),
  list_webhook_event_types: shape({
    items: array(
      shape({
        type: string,
        family: string,
        summary: string,
        since: string,
        deprecated: boolean,
        successor: string,
        schema: open(),
        sample: {},
      }),
    ),
  }),
  preview_warehouse_model: open("The model preview (columns and rows), or the finished check"),
  test_warehouse_connection: open("The connection check: ok and one entry per use tested"),
  catalog_feeds: open("The feed (id, source, status, schedule, last run), or the feeds"),
  catalog_slots: open("The slot, or the list of slots, by action"),
  lookalike_seeds: open("The seed set, or the list of seed sets, by action"),
  lookalike_backtest: open("The backtest, its series or the tuning result, by action"),
  preference_definitions: open("The preference definitions after the change, or the list"),
  query_analytics: open(
    "{ rows, meta, nextCursor? } for series, funnel, breakdown and query; the usage document",
  ),
  replace_catalog_items: open("The replacement: staged, committed or deleted, by step"),
  retention_preview: open("What a retention policy would delete, or the policy as stored"),
  recommend_monitors: open(
    "The monitors, the created monitor or the monitor after the change, by action",
  ),
  transformation_shadow: open("The shadow run's status and counts, by action"),
  transformation_failures: open(
    "A page of failed events: { items, nextCursor }, or all pages with all: true",
  ),
  destination_data_flow: open("What flows to one destination, or to all of them"),
  get_catalog_import: open("The import's status, or its rejected rows"),
  edge_limits: open("The limits the edge enforces for the key (GET /v1/limits), or the plan's"),
} satisfies Record<string, Schema>;
