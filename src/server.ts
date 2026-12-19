/**
 * Bivrotha MCP server: JSON-RPC 2.0 tools over the management API and the edge. No SDK dependency.
 * One file on purpose: the stdio binary (bin.ts) and the hosted endpoint (app /mcp) both import it.
 */
export const VERSION = "0.4.0";
export const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

export interface Config {
  /** Management API origin (the app), e.g. https://app.bivrotha.com */
  apiUrl: string;
  /** Edge origin for events and features. */
  edgeUrl: string;
  /** Bearer token for the management API (bvpat_… or an OAuth access token). */
  token?: string | undefined;
  /** Property/server API key for the edge. */
  apiKey?: string | undefined;
  /** Property id the bvk_ secret belongs to (server calls send X-Bivrotha-Property + X-Bivrotha-Secret). */
  propertyId?: string | undefined;
  /** Default org for tools that take one (BIVROTHA_ORG); an explicit `orgId` argument wins. */
  orgId?: string | undefined;
  /** Only read tools are listed and callable (BIVROTHA_MCP_READ_ONLY=1, or a read-only token). */
  readOnly?: boolean | undefined;
  /** Allowlist of tool names (BIVROTHA_MCP_TOOLS=a,b,c); unset = all. */
  tools?: string[] | undefined;
  /** Server name reported on initialize. */
  name?: string | undefined;
  fetch?: typeof fetch;
  /** Injected for tests (doctor polls). */
  sleep?: (ms: number) => Promise<void>;
}

/** read: no side effects. write: changes data. sensitive: changes sharing, consent, destinations or keys; needs confirm. */
export type Access = "read" | "write" | "sensitive";
type Args = Record<string, unknown>;

export interface Tool {
  name: string;
  description: string;
  access: Access;
  /** Needs the edge credentials (bvk_ secret + property id); hidden when they are not configured. */
  edge?: boolean;
  /** For write tools that are only sometimes sensitive (e.g. sharing mode other than private). */
  sensitiveWhen?: (a: Args) => boolean;
  /** Human summary of what a sensitive call would do, shown when confirmation is needed. */
  preview?: (a: Args) => string;
  inputSchema: Record<string, unknown>;
  run(a: Args, c: Config): Promise<unknown>;
}

// ---------- helpers ----------

const str = (a: Args, k: string): string => {
  const v = a[k];
  if (typeof v !== "string" || !v) throw new Error(`${k} is required`);
  return v;
};
const opt = (a: Args, k: string): string | undefined =>
  typeof a[k] === "string" && a[k] ? (a[k] as string) : undefined;
/** Org from the argument or the configured default. */
const orgOf = (a: Args, c: Config): string => {
  const v = opt(a, "orgId") ?? c.orgId;
  if (!v) throw new Error("orgId is required (or set BIVROTHA_ORG)");
  return v;
};
/** The API has two org parameter spellings (spec C5); send both. */
const orgQuery = (org: string, extra: Record<string, string | undefined> = {}) => {
  const q = new URLSearchParams({ orgId: org, org });
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== "") q.set(k, v);
  return q;
};
const enc = encodeURIComponent;
const strs = { type: "array", items: { type: "string" } };
/** A string-array argument as a comma list, or undefined when absent or empty. */
const list = (a: Args, k: string): string | undefined =>
  Array.isArray(a[k]) && (a[k] as unknown[]).length ? (a[k] as string[]).join(",") : undefined;

/** DELETE /events selector from tool arguments; at least one of eventId, subject or from+to. */
export function eventSelector(a: Args): Record<string, string | undefined> {
  const sel = {
    eventId: opt(a, "eventId"),
    subject: opt(a, "subject"),
    from: opt(a, "from"),
    to: opt(a, "to"),
    propertyId: opt(a, "propertyId"),
    eventName: opt(a, "eventName"),
  };
  if (!sel.eventId && !sel.subject && !(sel.from && sel.to))
    throw new Error("give eventId, subject, or from and to");
  return sel;
}

/** UUIDv7 (RFC 9562): time-ordered ids; the edge accepts any UUID version. */
export function uuidv7(now = Date.now()): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  for (let i = 0; i < 6; i++) b[i] = Math.floor(now / 2 ** (8 * (5 - i))) & 0xff;
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x70;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const obj = (props: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties: props,
  required,
});
const S = {
  org: { type: "string", format: "uuid", description: "Org id; defaults to BIVROTHA_ORG" },
  property: { type: "string", format: "uuid" },
  uuid: { type: "string", format: "uuid" },
  str: { type: "string" },
  all: {
    type: "boolean",
    description: "Follow nextCursor and return every page's items (keeps the sort)",
  },
  confirm: {
    type: "boolean",
    description: "Set true only after the user has explicitly agreed to this change",
  },
};

/** Typed text for the errors an agent can act on: 402 plan upgrade, 403 server_only/forbidden, invalid_cursor. */
export function errorHint(status: number, body: string): string | undefined {
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return undefined;
  }
  if (status === 402 && j.error === "plan_upgrade_required")
    return `plan_upgrade_required: ${j.featureName ?? j.feature ?? "this feature"} needs the ${j.requiredPlan ?? "a higher"} plan (current: ${j.plan ?? "unknown"}). Tell the user; do not retry.`;
  if (
    Array.isArray(j.fields) &&
    (j.fields as { rule?: string }[]).some((f) => f?.rule === "invalid_cursor")
  )
    return "invalid_cursor: the cursor is unknown, expired or from another sort/filter. List again without cursor, with the same sort.";
  if (status === 403 && typeof j.error === "string")
    return j.error === "server_only"
      ? "server_only: this call needs a server key (bvk_ secret), or a visitor token for a known subject. Do not retry with the same key."
      : `${j.error}: ${j.message ?? "not allowed with this token or key"}`;
  return undefined;
}

export class HttpError extends Error {
  /** API error code (body.error), or invalid_cursor for that field rule. */
  readonly code: string | undefined;
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    const hint = errorHint(status, body);
    super(`HTTP ${status}: ${hint ? `${hint} ` : ""}${body.slice(0, 500)}`);
    this.code = hint?.split(":")[0];
  }
}

async function call(c: Config, url: string, init: RequestInit): Promise<unknown> {
  const res = await (c.fetch ?? fetch)(url, init);
  const text = await res.text();
  if (!res.ok) throw new HttpError(res.status, text);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
const mgmt = (
  c: Config,
  path: string,
  init: RequestInit = {},
  extra: Record<string, string> = {},
) => {
  if (!c.token) throw new Error("BIVROTHA_TOKEN is not set (or run: bivrotha login)");
  return call(c, `${c.apiUrl}/api/v1${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${c.token}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...extra,
    },
  });
};
const edge = (c: Config, path: string, init: RequestInit = {}) => {
  if (!c.apiKey || !c.propertyId)
    throw new Error("BIVROTHA_API_KEY (bvk_ secret) and BIVROTHA_PROPERTY_ID must be set");
  return call(c, `${c.edgeUrl}${path}`, {
    ...init,
    headers: {
      "x-bivrotha-property": c.propertyId,
      "x-bivrotha-secret": c.apiKey,
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
  });
};
const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });
const post = (body: unknown): RequestInit => ({ method: "POST", ...json(body) });
const put = (body: unknown): RequestInit => ({ method: "PUT", ...json(body) });

/** One page as the API returns it, or (all) every page's items until nextCursor is null, up to max. */
async function listPages(
  c: Config,
  path: string,
  q: URLSearchParams,
  all: boolean,
  max = 1000,
): Promise<unknown> {
  if (!all) return mgmt(c, `${path}?${q}`);
  const items: unknown[] = [];
  let total: unknown;
  for (;;) {
    const j = (await mgmt(c, `${path}?${q}`)) as Record<string, unknown> | unknown[] | null;
    const page = Array.isArray(j)
      ? j
      : ((["items", "rows", "members", "nodes"].map((k) => j?.[k]).find(Array.isArray) ??
          []) as unknown[]);
    items.push(...page);
    total ??= Array.isArray(j) ? undefined : j?.total;
    const next = Array.isArray(j) ? null : (j?.nextCursor as string | null | undefined);
    if (!next) return { items, total, complete: true };
    if (items.length >= max)
      return { items: items.slice(0, max), total, complete: false, nextCursor: next };
    q.set("cursor", next);
  }
}

// ---------- explain / doctor (pure parts exported for tests) ----------

/** What a quarantine reason (engine pg_ports::reason) means and how to fix it. */
export const REASON_HINTS: Record<string, string> = {
  invalid_envelope:
    "The envelope failed validation: eventId must be a UUID (any version), purposes non-empty, occurredAt an RFC 3339 time.",
  unknown_schema:
    "No schema is registered for this event name and the property is strict; add one with put_schema.",
  schema_violation:
    "The attributes do not match the registered schema; detail names the fields. Compare with list_schemas.",
  unknown_fields:
    "The event has attributes the schema does not declare; add them to the schema or stop sending them.",
  sensitive:
    "The event carried sensitive data (detail names the fields); remove it or send it only from the server where allowed.",
  bad_timestamp: "occurredAt is missing, malformed or too far in the past or future.",
  bad_identifier: "A subject identifier is malformed; detail says which.",
  identity_frozen:
    "The subject's identity is frozen (for example during a rights request); events are held.",
  transform_failed: "A transformation on this event failed; check transformations for the event.",
};

export function explainVerdict(
  r: {
    accepted: {
      eventId: string;
      eventName: string;
      purposes: string[];
      ingestedAt: string | null;
    }[];
    rejected: { eventId: string; eventName: string; reason: string; detail: string[] }[];
  },
  eventId?: string,
) {
  const acc = r.accepted.find((e) => !eventId || e.eventId === eventId);
  if (acc)
    return {
      status: "accepted" as const,
      event: acc,
      next: "Stored. Profiles and analytics update asynchronously; read the profile back with lookup_profile.",
    };
  const rej = r.rejected.find((e) => !eventId || e.eventId === eventId);
  if (rej)
    return {
      status: "rejected" as const,
      event: rej,
      hint:
        REASON_HINTS[rej.reason] ??
        `Rejected with reason ${rej.reason}; see detail for the field and rule.`,
    };
  return {
    status: "not_found" as const,
    hint: "Not stored and not quarantined in the window. Either it is still in flight (retry in a few seconds), it was dropped before storage for lack of consent, or the edge never got it (check the HTTP status of the send).",
  };
}

export type Check = { name: string; status: "ok" | "warn" | "fail" | "skip"; detail: string };

/** One line per check plus an overall verdict. */
export const summarize = (checks: Check[]) => ({
  ok: !checks.some((c) => c.status === "fail"),
  checks,
});

const DAY = 86_400_000;
const domainNote = (d: string[] | undefined) =>
  d?.length ? `verified domains: ${d.join(", ")}` : "no verified domain (browser keys refused)";

async function doctor(a: Args, c: Config): Promise<unknown> {
  const checks: Check[] = [];
  const add = (name: string, status: Check["status"], detail: string) =>
    checks.push({ name, status, detail });
  const sleep = c.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));

  // 1. token, and clock skew from the server's Date header
  let me: { orgs?: string[]; readOnly?: boolean; sandboxOrgId?: string | null } | undefined;
  if (!c.token) add("token", "fail", "BIVROTHA_TOKEN is not set (or run: bivrotha login)");
  else {
    try {
      const res = await (c.fetch ?? fetch)(`${c.apiUrl}/api/v1/agents/me`, {
        headers: { authorization: `Bearer ${c.token}` },
      });
      if (!res.ok) add("token", "fail", `HTTP ${res.status}: the token is invalid or expired`);
      else {
        me = (await res.json()) as typeof me;
        add(
          "token",
          "ok",
          `valid${me?.readOnly ? ", read-only" : ""}${me?.sandboxOrgId ? ", sandbox" : ""}`,
        );
        const date = res.headers.get("date");
        if (date) {
          const skew = Math.abs(Date.now() - new Date(date).getTime());
          add(
            "clock",
            skew > 120_000 ? "warn" : "ok",
            `skew ${Math.round(skew / 1000)}s against the server`,
          );
        }
      }
    } catch (e) {
      add("token", "fail", `cannot reach ${c.apiUrl}: ${(e as Error).message}`);
    }
  }

  // 2. org
  const org = opt(a, "orgId") ?? c.orgId ?? (me?.orgs?.length === 1 ? me.orgs[0] : undefined);
  if (!org)
    add("org", me ? "fail" : "skip", "no orgId given, BIVROTHA_ORG unset, and several orgs");
  else if (me?.orgs && !me.orgs.includes(org))
    add("org", "fail", `token has no access to org ${org}`);
  else if (me) add("org", "ok", org);

  // 3. property and keys
  const propertyId = opt(a, "propertyId") ?? c.propertyId;
  if (org && me) {
    try {
      const props = (await mgmt(c, `/properties?${orgQuery(org)}`)) as {
        id: string;
        environment?: string;
        domains?: string[];
        sharingMode?: string;
      }[];
      const p = propertyId ? props.find((x) => x.id === propertyId) : undefined;
      if (!props.length)
        add("property", "fail", "the org has no property; create one with register_property");
      else if (propertyId && !p)
        add("property", "fail", `property ${propertyId} is not in org ${org}`);
      else if (p)
        add(
          "property",
          p.domains?.length ? "ok" : "warn",
          `${p.environment ?? "?"}, sharing ${p.sharingMode ?? "?"}, ${domainNote(p.domains)}`,
        );
      else add("property", "ok", `${props.length} properties`);
      const keys = (await mgmt(c, `/keys?${orgQuery(org, { propertyId: p?.id })}`)) as {
        id: string;
        revokedAt: string | null;
        expiresAt: string | null;
      }[];
      const now = Date.now();
      const live = keys.filter(
        (k) => !k.revokedAt && (!k.expiresAt || new Date(k.expiresAt).getTime() > now),
      );
      const soon = live.filter(
        (k) => k.expiresAt && new Date(k.expiresAt).getTime() - now < 14 * DAY,
      );
      if (!live.length) add("keys", "fail", "no active server key; create one with create_key");
      else if (soon.length)
        add("keys", "warn", `${soon.length} of ${live.length} active keys expire within 14 days`);
      else add("keys", "ok", `${live.length} active`);
    } catch (e) {
      add("property", "fail", (e as Error).message);
    }
  }

  // 4. edge round trip: send, see it stored, read the profile back
  if (!c.apiKey || !c.propertyId)
    add("edge", "skip", "BIVROTHA_API_KEY / BIVROTHA_PROPERTY_ID not set");
  else if (a.roundTrip === false || c.readOnly)
    add("edge", "skip", c.readOnly ? "read-only mode sends nothing" : "roundTrip: false");
  else {
    const subject = `doctor-${uuidv7()}`;
    const eventId = uuidv7();
    try {
      await edge(c, "/v1/events", post(testEnvelope("bivrotha_doctor", {}, subject, eventId)));
      add("edge.send", "ok", `202 for event ${eventId}`);
      if (org && me) {
        let verdict: ReturnType<typeof explainVerdict> | undefined;
        for (let i = 0; i < 5; i++) {
          const r = (await mgmt(
            c,
            `/agents/events?${orgQuery(org, { eventId, minutes: "10" })}`,
          )) as Parameters<typeof explainVerdict>[0];
          verdict = explainVerdict(r, eventId);
          if (verdict.status !== "not_found") break;
          await sleep(1000 * (i + 1));
        }
        add(
          "edge.stored",
          verdict?.status === "accepted" ? "ok" : "fail",
          verdict?.status === "accepted"
            ? "event stored"
            : `${verdict?.status}: ${verdict && "hint" in verdict ? verdict.hint : ""}`,
        );
      }
      try {
        await edge(c, `/v1/profiles/${enc(subject)}/features?purpose=analytics`);
        add("edge.profile", "ok", "profile read back");
      } catch (e) {
        add("edge.profile", "fail", (e as Error).message);
      }
    } catch (e) {
      add("edge.send", "fail", (e as Error).message);
    }
  }
  return summarize(checks);
}

/** Tool arguments -> the edge-shaped lookalike request (docs/design/lookalike.md section 5). */
export function lookalikeQuery(a: Args): Record<string, unknown> {
  const anon = opt(a, "anonymousId");
  const acct = opt(a, "accountId");
  if (anon && acct) throw new Error("give anonymousId or accountId, not both");
  if (a.scope !== undefined && !["site", "network", "auto"].includes(String(a.scope)))
    throw new Error("scope must be site, network or auto");
  const b: Record<string, unknown> = {};
  if (anon) b.subject = { anonymousId: anon };
  if (acct) b.subject = { accountId: acct };
  if (a.context && typeof a.context === "object") b.context = a.context;
  if (Array.isArray(a.consentPurposes)) b.consent = { purposes: a.consentPurposes };
  if (a.scope !== undefined) b.scope = a.scope;
  if (Array.isArray(a.outcomes) && a.outcomes.length) b.outcomes = a.outcomes;
  if (a.explain === true) b.explain = true;
  return b;
}

const testEnvelope = (event: string, props: unknown, subject: string, eventId = uuidv7()) => ({
  // Envelope per proto/bivrotha/event/v1 (protojson); the edge fills tenant/property from the key.
  eventId,
  eventName: event,
  occurredAt: new Date().toISOString(),
  subject: { propertyIdScoped: subject },
  purposes: ["PURPOSE_ANALYTICS"],
  attributes: props ?? {},
});

// ---------- tools ----------

export const TOOLS: Tool[] = [
  // --- orientation
  {
    name: "whoami",
    access: "read",
    description:
      "Who this token is: user, agent label, read-only and sandbox flags, and the orgs and roles it can use. Call this first.",
    inputSchema: obj({}),
    run: (_a, c) => mgmt(c, "/agents/me"),
  },
  {
    name: "doctor",
    access: "read",
    description:
      "Checks the whole setup and says what is wrong: token, org, property and domains, server keys, clock skew, and (with an edge key) a test event round trip and a profile read-back. Sends one test event to the edge unless roundTrip is false.",
    inputSchema: obj({ orgId: S.org, propertyId: S.property, roundTrip: { type: "boolean" } }),
    run: doctor,
  },
  {
    name: "list_orgs",
    access: "read",
    description: "List the orgs this token can see.",
    inputSchema: obj({}),
    run: (_a, c) => mgmt(c, "/orgs"),
  },
  {
    name: "billing_summary",
    access: "read",
    description:
      "The org's plan, usage against its quota and the month-end forecast (GET /billing).",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/billing?${orgQuery(orgOf(a, c))}`),
  },
  {
    name: "get_billing_identity",
    access: "read",
    description:
      "The org this one pays through (shared billing identity), the payer and its billing group " +
      "(GET /billing/identity).",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/billing/identity?${orgQuery(orgOf(a, c))}`),
  },
  {
    name: "list_aspects",
    access: "read",
    description:
      "Standard aspects (what a profile can say about a person, e.g. demographics.age_band) with this " +
      "org's overrides (GET /aspects). search matches key/label/description; domain is a comma list; " +
      "page with cursor (or all: true for every page). GET /aspects/domains lists the domains.",
    inputSchema: obj({
      orgId: S.org,
      search: S.str,
      domain: S.str,
      sensitivity: S.str,
      sort: S.str,
      cursor: S.str,
      limit: { type: "integer" },
      all: S.all,
    }),
    run: (a, c) =>
      listPages(
        c,
        "/aspects",
        orgQuery(orgOf(a, c), {
          search: opt(a, "search"),
          domain: opt(a, "domain"),
          sensitivity: opt(a, "sensitivity"),
          sort: opt(a, "sort"),
          cursor: opt(a, "cursor"),
          limit: a.limit === undefined ? undefined : String(a.limit),
        }),
        a.all === true,
      ),
  },
  {
    name: "list_all",
    access: "read",
    description:
      "Any management list (path like /audiences, /flags, /schemas, /aspects), keyset-paged: one page with " +
      "cursor, or all: true to follow nextCursor to the end (capped at maxItems, default 1000). query takes " +
      "sort (e.g. -createdAt,name), search, limit and filter[field]; the same sort is kept across pages.",
    inputSchema: obj(
      {
        orgId: S.org,
        path: S.str,
        query: { type: "object", additionalProperties: { type: "string" } },
        cursor: S.str,
        all: S.all,
        maxItems: { type: "integer" },
      },
      ["path"],
    ),
    run: (a, c) => {
      const path = `/${str(a, "path")
        .replace(/^\/+/, "")
        .replace(/^api\/v1\//, "")}`;
      if (path.includes("?")) throw new Error("put parameters in query, not in path");
      const q = orgQuery(orgOf(a, c), {
        ...((a.query as Record<string, string> | undefined) ?? {}),
        cursor: opt(a, "cursor"),
      });
      return listPages(
        c,
        path,
        q,
        a.all === true,
        typeof a.maxItems === "number" ? a.maxItems : 1000,
      );
    },
  },
  {
    name: "get_aspect",
    access: "read",
    description:
      "One aspect with its consent rules, outgoing/incoming relations (derived_from, implies, " +
      "correlates_with, ...) and the relation graph around it (GET /aspects/{key}; depth 1 or 2).",
    inputSchema: obj({ orgId: S.org, key: S.str, depth: { type: "integer" } }, ["key"]),
    run: (a, c) =>
      mgmt(
        c,
        `/aspects/${enc(str(a, "key"))}?${orgQuery(orgOf(a, c), {
          depth: a.depth === undefined ? undefined : String(a.depth),
        })}`,
      ),
  },
  {
    name: "override_aspect",
    access: "write",
    sensitiveWhen: (a) => a.purposes !== undefined || a.explicitConsent !== undefined,
    preview: (a) =>
      `change consent of aspect ${String(a.key)}: purposes ${JSON.stringify(a.purposes ?? "unchanged")}, ` +
      `explicit consent ${String(a.explicitConsent ?? "unchanged")}`,
    description:
      "Override a standard aspect for this org (PUT /aspects/{key}/override): disabled, label, " +
      "purposes, explicitConsent. Special categories stay site-only with explicit consent.",
    inputSchema: obj(
      {
        orgId: S.org,
        key: S.str,
        disabled: { type: "boolean" },
        label: S.str,
        purposes: strs,
        explicitConsent: { type: "boolean" },
      },
      ["key"],
    ),
    run: (a, c) =>
      mgmt(c, `/aspects/${enc(str(a, "key"))}/override?${orgQuery(orgOf(a, c))}`, {
        method: "PUT",
        ...json(
          Object.fromEntries(
            ["disabled", "label", "purposes", "explicitConsent"]
              .filter((k) => a[k] !== undefined)
              .map((k) => [k, a[k]]),
          ),
        ),
      }),
  },
  {
    name: "clear_aspect_override",
    access: "write",
    description: "Remove this org's override of an aspect (DELETE /aspects/{key}/override).",
    inputSchema: obj({ orgId: S.org, key: S.str }, ["key"]),
    run: (a, c) =>
      mgmt(c, `/aspects/${enc(str(a, "key"))}/override?${orgQuery(orgOf(a, c))}`, {
        method: "DELETE",
      }),
  },
  {
    name: "find_by_labels",
    access: "read",
    description:
      "Resources of any kind whose labels match a selector like team=growth,tier!=gold,owner,!legacy " +
      "(GET /labels). kind limits the kinds (comma list, e.g. flags,journeys).",
    inputSchema: obj({ orgId: S.org, selector: S.str, kind: S.str }, ["selector"]),
    run: (a, c) => {
      const q = new URLSearchParams({ selector: str(a, "selector") });
      if (a.kind) q.set("kind", str(a, "kind"));
      return mgmt(c, `/labels?${q}&${orgQuery(orgOf(a, c))}`);
    },
  },
  {
    name: "get_labels",
    access: "read",
    description:
      "Name, description and labels of one resource (GET /labels/{kind}/{id}; flags: id is <propertyId>/<key>).",
    inputSchema: obj({ orgId: S.org, kind: S.str, id: S.str }, ["kind", "id"]),
    run: (a, c) =>
      mgmt(
        c,
        `/labels/${enc(str(a, "kind"))}/${str(a, "id").split("/").map(enc).join("/")}?${orgQuery(orgOf(a, c))}`,
      ),
  },
  {
    name: "set_labels",
    access: "write",
    description:
      "Set the name (flags, connectors, properties, api-keys, alert-channels), description and/or " +
      "replace the labels of one resource (PATCH /labels/{kind}/{id}; send labels {} to clear).",
    inputSchema: obj(
      {
        orgId: S.org,
        kind: S.str,
        id: S.str,
        name: S.str,
        description: S.str,
        labels: { type: "object", additionalProperties: { type: "string" } },
      },
      ["kind", "id"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/labels/${enc(str(a, "kind"))}/${str(a, "id").split("/").map(enc).join("/")}?${orgQuery(orgOf(a, c))}`,
        {
          method: "PATCH",
          ...json({
            ...(a.name !== undefined ? { name: a.name } : {}),
            ...(a.description !== undefined ? { description: a.description } : {}),
            ...(a.labels !== undefined ? { labels: a.labels } : {}),
          }),
        },
      ),
  },
  {
    name: "list_invoices",
    access: "read",
    description: "The org's invoices, newest first (GET /billing/invoices).",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/billing/invoices?${orgQuery(orgOf(a, c))}`),
  },
  {
    name: "list_properties",
    access: "read",
    description:
      "List the properties (sites/apps) of an org, with environment, sharing mode and verified domains.",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/properties?${orgQuery(orgOf(a, c))}`),
  },
  {
    name: "register_property",
    access: "write",
    sensitiveWhen: (a) => a.sharingMode !== undefined && a.sharingMode !== "private",
    preview: (a) =>
      `Create a property with sharing mode "${String(a.sharingMode)}": its data becomes available beyond this org.`,
    description:
      "Register a new property (site/app) in an org. Sharing modes other than private need confirm: true.",
    inputSchema: obj({
      orgId: S.org,
      nicheNode: {
        type: "string",
        description: "Taxonomy node id from GET /api/v1/network/taxonomy, e.g. commerce.fashion",
      },
      sharingMode: {
        enum: ["private", "network", "collab"],
        description:
          "private: nothing leaves the org. network: consenting visitors' scored interests cross; get cold-start interests, lookalikes, benchmarks. collab: network plus clean rooms you approve. See /docs/network",
      },
      environment: { enum: ["dev", "staging", "prod"] },
      confirm: S.confirm,
    }),
    run: (a, c) =>
      mgmt(
        c,
        "/properties",
        post({
          orgId: orgOf(a, c),
          ...(a.nicheNode ? { nicheNode: a.nicheNode } : {}),
          ...(a.sharingMode ? { sharingMode: a.sharingMode } : {}),
          ...(a.environment ? { environment: a.environment } : {}),
        }),
      ),
  },
  {
    name: "update_property",
    access: "write",
    sensitiveWhen: (a) => a.sharingMode !== undefined,
    preview: (a) => `Change the property's sharing mode to "${String(a.sharingMode)}".`,
    description:
      "Change a property's niche, environment or sharing mode. Changing sharing mode needs confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        propertyId: S.property,
        nicheNode: { type: ["string", "null"] },
        sharingMode: { enum: ["private", "network", "collab"] },
        environment: { enum: ["dev", "staging", "prod"] },
        confirm: S.confirm,
      },
      ["propertyId"],
    ),
    run: (a, c) => {
      const { orgId: _o, propertyId: _p, confirm: _c, ...body } = a;
      return mgmt(c, `/properties/${enc(str(a, "propertyId"))}?${orgQuery(orgOf(a, c))}`, {
        method: "PUT",
        ...json(body),
      });
    },
  },

  // --- profiles and recommendations
  {
    name: "lookup_profile",
    access: "read",
    description:
      "Everything known about one subject (account id or anonymous id) in an org: traits, interests, segments, scores. Use consent_status for consent.",
    inputSchema: obj(
      {
        orgId: S.org,
        subject: S.str,
        purpose: S.str,
        include: { ...strs, description: "Sections only, e.g. features, preferences, audiences" },
        keys: { ...strs, description: "Feature keys or globs, e.g. interest.*" },
        explain: { type: "boolean", description: "Add why each value is there (PRO-4)" },
      },
      ["subject"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/profiles?${orgQuery(orgOf(a, c), {
          subject: str(a, "subject"),
          purpose: opt(a, "purpose"),
          include: list(a, "include"),
          keys: list(a, "keys"),
          explain: a.explain === true ? "1" : undefined,
        })}`,
      ),
  },
  {
    name: "get_group",
    access: "read",
    description:
      "Account or group profile (a company, team or household): its traits and members, with member profiles rolled up.",
    inputSchema: obj(
      {
        orgId: S.org,
        group: S.str,
        purpose: { type: "string", description: "Roll up only data allowed for this purpose" },
        after: { type: "string", description: "Member paging cursor from the last page" },
        limit: { type: "integer", minimum: 1, maximum: 1000 },
      },
      ["group"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/profiles/groups?${orgQuery(orgOf(a, c), {
          group: str(a, "group"),
          purpose: opt(a, "purpose"),
          after: opt(a, "after"),
          limit: a.limit === undefined ? undefined : String(a.limit),
        })}`,
      ),
  },
  {
    name: "put_group",
    access: "write",
    sensitiveWhen: (a) =>
      ["members", "addMembers", "removeMembers"].some((k) => Array.isArray(a[k])),
    preview: (a) => {
      const n = (k: string) => (Array.isArray(a[k]) ? (a[k] as unknown[]).length : 0);
      return Array.isArray(a.members)
        ? `Replace the members of group "${String(a.group)}" with ${n("members")} subject(s).`
        : `Add ${n("addMembers")} and remove ${n("removeMembers")} member(s) of group "${String(a.group)}".`;
    },
    description:
      "Create or update a group profile: traits merge into the stored ones; members replaces the member list, addMembers/removeMembers change it (up to 5000 each). Member changes need confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        group: S.str,
        kind: { type: "string", description: "e.g. account, team, household" },
        traits: { type: "object" },
        members: {
          type: "array",
          items: obj({ subject: S.str, role: S.str }, ["subject"]),
          maxItems: 10000,
        },
        addMembers: {
          type: "array",
          items: obj({ subject: S.str, role: S.str }, ["subject"]),
          maxItems: 5000,
        },
        removeMembers: {
          type: "array",
          items: obj({ subject: S.str, role: S.str }, ["subject"]),
          maxItems: 5000,
        },
        confirm: S.confirm,
      },
      ["group"],
    ),
    run: (a, c) => {
      const { orgId: _o, group: _g, confirm: _c, ...body } = a;
      return mgmt(
        c,
        `/profiles/groups?${orgQuery(orgOf(a, c), { group: str(a, "group") })}`,
        put(body),
      );
    },
  },
  {
    name: "list_groups",
    access: "read",
    description:
      "List the org's group profiles (accounts, teams, households) by id with kind and member count. Groups come from put_group or from `group` events. Page with after = next.",
    inputSchema: obj({
      orgId: S.org,
      after: { type: "string", description: "next from the last page" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
    }),
    run: (a, c) =>
      mgmt(
        c,
        `/profiles/groups/list?${orgQuery(orgOf(a, c), {
          after: opt(a, "after"),
          limit: a.limit === undefined ? undefined : String(a.limit),
        })}`,
      ),
  },
  {
    name: "delete_group",
    access: "sensitive",
    preview: (a) => `Delete group "${String(a.group)}" and its memberships (member profiles stay).`,
    description:
      "Delete a group profile and its member list; member profiles are kept. Needs confirm: true.",
    inputSchema: obj({ orgId: S.org, group: S.str, confirm: S.confirm }, ["group"]),
    run: (a, c) =>
      mgmt(c, `/profiles/groups?${orgQuery(orgOf(a, c), { group: str(a, "group") })}`, {
        method: "DELETE",
      }),
  },
  {
    name: "get_features",
    access: "read",
    edge: true,
    description:
      "Read profile features for a subject under a purpose, from the edge (what your app would see).",
    inputSchema: obj(
      { subject: S.str, names: { type: "array", items: { type: "string" } }, purpose: S.str },
      ["subject", "purpose"],
    ),
    run: (a, c) => {
      const q = new URLSearchParams({ purpose: str(a, "purpose") });
      if (Array.isArray(a.names) && a.names.length) q.set("keys", a.names.join(","));
      return edge(c, `/v1/profiles/${enc(str(a, "subject"))}/features?${q}`);
    },
  },
  {
    name: "recommend",
    access: "read",
    description:
      "Rank candidate items for a subject (co-visitation and interests), excluding seen items. Returns item ids with scores.",
    inputSchema: obj(
      {
        orgId: S.org,
        subject: S.str,
        purpose: { type: "string", description: "e.g. recommendations or personalization" },
        candidateIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
        seenIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
        limit: { type: "integer", minimum: 1, maximum: 100 },
      },
      ["subject", "purpose", "candidateIds"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/audiences/recommend?${orgQuery(orgOf(a, c))}`,
        post({
          subjectId: str(a, "subject"),
          purpose: str(a, "purpose"),
          candidateIds: a.candidateIds,
          ...(a.seenIds ? { seenIds: a.seenIds } : {}),
          ...(a.limit ? { limit: a.limit } : {}),
        }),
      ),
  },
  // --- lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids
  {
    name: "lookalike_query",
    access: "read",
    description:
      "What visitors like this one went on to do: conversion (with lift over the base rate), AOV, LTV band, top categories/brands/sizes, next items, discount responsiveness, return and churn risk, channel and best send hour. Works for a first-time visitor from context alone (referrer, utm, userAgent, landingUrl, localHour, in-session events). Returns status insufficient_support, no_consent or index_building with no numbers when it cannot answer.",
    inputSchema: obj({
      orgId: S.org,
      context: {
        type: "object",
        description:
          'First request and session, e.g. {"utm":{"source":"tiktok","medium":"paid"},"landingUrl":"https://shop/dresses","localHour":21,"events":[{"type":"viewed","itemId":"sku1"}]}',
      },
      anonymousId: S.str,
      accountId: S.str,
      consentPurposes: {
        ...strs,
        description:
          'The site\'s consent state, e.g. ["personalization_site"]; without it only non-personal context is used',
      },
      scope: { type: "string", enum: ["site", "network", "auto"] },
      outcomes: { ...strs, description: 'Limit the answer, e.g. ["conversion","categories"]' },
      explain: { type: "boolean", description: "Top contributing dimensions" },
    }),
    run: (a, c) => mgmt(c, `/lookalike/query?${orgQuery(orgOf(a, c))}`, post(lookalikeQuery(a))),
  },
  {
    name: "lookalike_score",
    access: "read",
    edge: true,
    description:
      "How similar one visitor is to a seed (e.g. best_customers): {score, percentile} from the edge " +
      "(POST /v1/lookalike/score). Give anonymousId or accountId, or context for a first-time visitor.",
    inputSchema: obj(
      {
        seed: S.str,
        anonymousId: S.str,
        accountId: S.str,
        context: {
          type: "object",
          description: "First request and session, as for lookalike_query",
        },
      },
      ["seed"],
    ),
    run: (a, c) => {
      const { subject, context } = lookalikeQuery(a);
      return edge(c, "/v1/lookalike/score", post({ seed: str(a, "seed"), subject, context }));
    },
  },
  {
    name: "lookalike_seeds",
    access: "write",
    description:
      "Seeds for similar-to-seed scores and lookalike audiences: list them, add one from a segment, audience, uploaded list or predicate (needs at least 50 members), or remove one. `best_customers` (top LTV decile) is built in.",
    inputSchema: obj(
      {
        orgId: S.org,
        action: { type: "string", enum: ["list", "add", "remove"] },
        name: S.str,
        source: { type: "string", enum: ["segment", "audience", "list", "predicate"] },
        ref: { type: "string", description: "Segment/audience/list id, or the predicate" },
        seedId: S.str,
      },
      ["action"],
    ),
    run: (a, c) => {
      const q = orgQuery(orgOf(a, c));
      const action = str(a, "action");
      if (action === "list") return mgmt(c, `/lookalike/seeds?${q}`);
      if (action === "add")
        return mgmt(
          c,
          `/lookalike/seeds?${q}`,
          post({ name: str(a, "name"), source: str(a, "source"), ref: str(a, "ref") }),
        );
      if (action === "remove")
        return mgmt(c, `/lookalike/seeds/${enc(str(a, "seedId"))}?${q}`, { method: "DELETE" });
      throw new Error("action must be list, add or remove");
    },
  },
  {
    name: "lookalike_backtest",
    access: "write",
    description:
      "Measure how well lookalikes predict: `run` starts a backtest (held-out recent visitors, context-only and full; AUC, log-loss, calibration, top-decile lift vs base rate and a context-only baseline, category and next-item hit rates) and returns its id; `show` reads one.",
    inputSchema: obj(
      {
        orgId: S.org,
        action: { type: "string", enum: ["run", "show"] },
        backtestId: S.str,
        params: { type: "object", description: 'Optional, e.g. {"horizonDays":30}' },
      },
      ["action"],
    ),
    run: (a, c) => {
      const q = orgQuery(orgOf(a, c));
      const action = str(a, "action");
      if (action === "run")
        return mgmt(c, `/lookalike/backtests?${q}`, post((a.params as object | undefined) ?? {}));
      if (action === "show")
        return mgmt(c, `/lookalike/backtests/${enc(str(a, "backtestId"))}?${q}`);
      throw new Error("action must be run or show");
    },
  },
  {
    name: "consent_status",
    access: "read",
    description:
      "Stored consent for a subject: granted purposes from the newest unrevoked receipt, GPC, jurisdiction mode and history. No receipt means unknown, treated as denied.",
    inputSchema: obj({ orgId: S.org, subject: S.str }, ["subject"]),
    run: (a, c) =>
      mgmt(c, `/agents/consent?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`),
  },
  {
    name: "get_consent_settings",
    access: "read",
    description:
      "Consent settings of the org (or one property): region policies and the consent platform (cmp) whose webhook shape POST /v1/consent/webhook decodes for this org.",
    inputSchema: obj({ orgId: S.org, propertyId: S.property }),
    run: (a, c) =>
      mgmt(c, `/consent/settings?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
  },
  {
    name: "set_consent_settings",
    access: "write",
    description:
      "Replace consent settings: cmp picks the org's consent platform adapter (catalog id from GET /api/v1/integrations; null = deployment default), regions replaces region policies. Needs property.manage and may require approval.",
    inputSchema: obj({
      orgId: S.org,
      propertyId: S.property,
      cmp: { type: ["string", "null"], description: "CMP adapter id from the integration catalog" },
      regions: { type: "array", items: { type: "object" } },
    }),
    run: (a, c) =>
      mgmt(
        c,
        "/consent/settings",
        put({
          orgId: orgOf(a, c),
          ...(opt(a, "propertyId") ? { propertyId: opt(a, "propertyId") } : {}),
          ...("cmp" in a ? { cmp: a.cmp } : {}),
          ...(a.regions ? { regions: a.regions } : {}),
        }),
      ),
  },
  // --- preferences (PREF-1, PREF-5)
  {
    name: "get_preferences",
    access: "read",
    description:
      "Stored preferences of a subject (stated, inferred and network values). With history: true, who or what set each value and when, newest first.",
    inputSchema: obj(
      {
        orgId: S.org,
        subject: S.str,
        propertyId: S.property,
        history: { type: "boolean", description: "List who or what set each value" },
        limit: { type: "integer", minimum: 1, maximum: 1000 },
      },
      ["subject"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/profiles/preferences?${orgQuery(orgOf(a, c), {
          subject: str(a, "subject"),
          property: opt(a, "propertyId") ?? c.propertyId,
          history: a.history === true ? "1" : undefined,
          limit: typeof a.limit === "number" ? String(a.limit) : undefined,
        })}`,
      ),
  },
  {
    name: "set_preferences",
    access: "write",
    description:
      "Set preferences of a subject: values maps key to value (null clears a key). Recorded as set by your member id; a stated value wins over inferred and network ones.",
    inputSchema: obj(
      {
        orgId: S.org,
        subject: S.str,
        propertyId: S.property,
        values: { type: "object" },
        source: { type: "string", enum: ["stated", "inferred", "network"] },
        confidence: { type: "number", minimum: 0, maximum: 1 },
      },
      ["subject", "values"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/profiles/preferences?${orgQuery(orgOf(a, c), {
          subject: str(a, "subject"),
          property: opt(a, "propertyId") ?? c.propertyId,
        })}`,
        put({
          values: a.values,
          ...(a.source ? { source: a.source } : {}),
          ...(typeof a.confidence === "number" ? { confidence: a.confidence } : {}),
        }),
      ),
  },

  // --- events
  {
    name: "send_test_event",
    access: "write",
    edge: true,
    description:
      "Send one test event through the edge (fresh UUID id, analytics purpose) to validate a schema and key. Then call explain_event with the returned eventId.",
    inputSchema: obj({ event: S.str, props: { type: "object" }, accountId: S.str }, ["event"]),
    run: async (a, c) => {
      const env = testEnvelope(str(a, "event"), a.props, `mcp-test-${crypto.randomUUID()}`);
      if (a.accountId) (env.subject as Record<string, unknown>).accountId = a.accountId;
      const r = await edge(c, "/v1/events", post(env));
      return { eventId: env.eventId, response: r };
    },
  },
  {
    name: "recent_events",
    access: "read",
    description:
      "Recent accepted events (with purposes and attribute names, never values) and rejected ones (with reason) for an org, newest first. Filter by property, event name, subject or event id.",
    inputSchema: obj({
      orgId: S.org,
      propertyId: S.property,
      event: S.str,
      subject: S.str,
      eventId: S.str,
      minutes: { type: "integer", minimum: 1, maximum: 1440 },
      limit: { type: "integer", minimum: 1, maximum: 200 },
    }),
    run: (a, c) =>
      mgmt(
        c,
        `/agents/events?${orgQuery(orgOf(a, c), {
          propertyId: opt(a, "propertyId"),
          event: opt(a, "event"),
          subject: opt(a, "subject"),
          eventId: opt(a, "eventId"),
          minutes: a.minutes === undefined ? undefined : String(a.minutes),
          limit: a.limit === undefined ? undefined : String(a.limit),
        })}`,
      ),
  },
  {
    name: "event_fate",
    access: "read",
    edge: true,
    description:
      "Did it arrive, from the edge: one event's fate (accepted, quarantined with a reason, dropped for consent) by eventId, or the newest events of the property filtered by status and subject.",
    inputSchema: obj({
      eventId: S.str,
      status: {
        type: "string",
        enum: ["queued", "processed", "stored", "quarantined", "failed", "test", "anonymous"],
      },
      subject: S.str,
      limit: { type: "integer", minimum: 1, maximum: 200 },
    }),
    run: (a, c) => {
      const id = opt(a, "eventId");
      if (id) return edge(c, `/v1/events/${enc(id)}`);
      const q = new URLSearchParams();
      for (const k of ["status", "subject"]) if (opt(a, k)) q.set(k, opt(a, k)!);
      if (a.limit !== undefined) q.set("limit", String(a.limit));
      return edge(c, `/v1/events${q.size ? `?${q}` : ""}`);
    },
  },
  {
    name: "profile_changes",
    access: "read",
    edge: true,
    description:
      "Profile change feed from the edge (PRO-10): audiences entered or left, interests crossed, scores moved, after a cursor. Pass the returned next as after to page. names=legacy returns segment_* kinds.",
    inputSchema: obj({
      after: S.str,
      subject: S.str,
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      names: { type: "string", enum: ["legacy"] },
    }),
    run: (a, c) => {
      const q = new URLSearchParams();
      for (const k of ["after", "subject", "names"]) if (opt(a, k)) q.set(k, opt(a, k)!);
      if (a.limit !== undefined) q.set("limit", String(a.limit));
      return edge(c, `/v1/profiles/changes?${q}`);
    },
  },
  {
    name: "alias_identity",
    access: "sensitive",
    edge: true,
    preview: (a) =>
      `Join anonymous id "${String(a.anonymousId)}" to account "${String(a.accountId)}": ` +
      "their profiles and events merge.",
    description:
      "Join an anonymous id to an account (ID-2) through the edge and say what happened: profileId, merged, accountWasKnown, eventsMoved. Merges profiles, so this needs confirm: true.",
    inputSchema: obj({ anonymousId: S.str, accountId: S.str, confirm: S.confirm }, [
      "anonymousId",
      "accountId",
    ]),
    run: (a, c) =>
      edge(
        c,
        "/v1/alias",
        post({ anonymousId: str(a, "anonymousId"), accountId: str(a, "accountId") }),
      ),
  },
  {
    name: "get_event_policy",
    access: "read",
    description:
      "A property's event policy (EV-3, EV-5, EV-13): schemaMode, piiMode and per-event rules (sampleRate, dailyBudget).",
    inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
    run: (a, c) =>
      mgmt(c, `/events/policy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`),
  },
  {
    name: "set_event_policy",
    access: "sensitive",
    preview: (a) =>
      `Replace the event policy of property ${String(a.propertyId)}: schemaMode=${String(a.schemaMode ?? "warn")}, ` +
      `piiMode=${String(a.piiMode ?? "flag")}, ${Object.keys((a.rules as object) ?? {}).length} rule(s). The edge applies it within ~30 seconds.`,
    description:
      "Replace a property's event policy: schemaMode, piiMode and rules (event glob -> {sampleRate 0..1, dailyBudget}). Events over budget or sampled out are dropped, so this needs confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        propertyId: S.property,
        schemaMode: { type: "string", enum: ["off", "warn", "quarantine", "reject"] },
        piiMode: { type: "string", enum: ["off", "flag", "redact", "block"] },
        rules: {
          type: "object",
          additionalProperties: obj({
            sampleRate: { type: "number", minimum: 0, maximum: 1 },
            dailyBudget: { type: "integer", minimum: 1 },
          }),
        },
        confirm: S.confirm,
      },
      ["propertyId"],
    ),
    run: (a, c) => {
      const { orgId: _o, propertyId: _p, confirm: _c, ...body } = a;
      return mgmt(
        c,
        `/events/policy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
        put(body),
      );
    },
  },
  {
    name: "explain_event",
    access: "read",
    description:
      "Why an event did or did not land: accepted, rejected (with the reason and the fix) or not found, plus its schema. Give eventId (best) or event name.",
    inputSchema: obj({ orgId: S.org, eventId: S.str, event: S.str }),
    run: async (a, c) => {
      const org = orgOf(a, c);
      const eventId = opt(a, "eventId");
      const event = opt(a, "event");
      if (!eventId && !event) throw new Error("eventId or event is required");
      const r = (await mgmt(
        c,
        `/agents/events?${orgQuery(org, { eventId, event, minutes: "1440", limit: "20" })}`,
      )) as Parameters<typeof explainVerdict>[0];
      const verdict = explainVerdict(r, eventId);
      const name = event ?? (verdict.status !== "not_found" ? verdict.event.eventName : undefined);
      let schema: unknown = null;
      if (name)
        schema = await mgmt(c, `/schemas?${orgQuery(org, { event: name })}`).catch((e: unknown) =>
          e instanceof HttpError && e.status === 404 ? "no schema registered" : null,
        );
      return { ...verdict, schema };
    },
  },

  // --- schemas
  {
    name: "list_schemas",
    access: "read",
    description: "List event schemas in the registry, or fetch one by event name.",
    inputSchema: obj({ orgId: S.org, event: S.str }),
    run: (a, c) => mgmt(c, `/schemas?${orgQuery(orgOf(a, c), { event: opt(a, "event") })}`),
  },
  {
    name: "install_vocabulary",
    access: "write",
    description:
      "Install the standard event vocabulary into the org's schema registry (POST /schemas/vocabulary). " +
      "version defaults to the latest; merge keeps existing schemas instead of replacing them.",
    inputSchema: obj({ orgId: S.org, version: S.str, merge: { type: "boolean" } }),
    run: (a, c) =>
      mgmt(
        c,
        `/schemas/vocabulary?${orgQuery(orgOf(a, c), {
          version: opt(a, "version"),
          merge: a.merge === undefined ? undefined : String(a.merge),
        })}`,
        { method: "POST" },
      ),
  },
  {
    name: "put_schema",
    access: "write",
    sensitiveWhen: (a) => a.defaultSharing === "network",
    preview: () =>
      "Register the schema with default sharing network: matching events are shared on the network.",
    description:
      "Create or replace the JSON Schema for an event name. defaultSharing network needs confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        eventName: S.str,
        jsonSchema: { type: "object" },
        defaultSharing: { enum: ["private", "network"] },
        confirm: S.confirm,
      },
      ["eventName", "jsonSchema"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/schemas?${orgQuery(orgOf(a, c))}`,
        put({
          eventName: str(a, "eventName"),
          jsonSchema: a.jsonSchema,
          ...(a.defaultSharing ? { defaultSharing: a.defaultSharing } : {}),
        }),
      ),
  },

  {
    name: "list_schema_settings",
    access: "read",
    description:
      "Per event name: allowed schema changes (none, minor, major) and sensitive attributes " +
      "with the purposes allowed to keep each.",
    inputSchema: obj({ orgId: S.org, event: S.str }),
    run: (a, c) =>
      mgmt(c, `/schemas/settings?${orgQuery(orgOf(a, c), { event: opt(a, "event") })}`),
  },
  {
    name: "put_schema_settings",
    access: "write",
    description:
      "Set an event's allowed schema changes and sensitive attributes (attribute -> purposes " +
      "allowed to keep it; the edge drops it for any other purpose).",
    inputSchema: obj(
      {
        orgId: S.org,
        eventName: S.str,
        compatibility: { enum: ["none", "minor", "major"] },
        sensitive: { type: "object", additionalProperties: { type: "array", items: S.str } },
      },
      ["eventName"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/schemas/settings?${orgQuery(orgOf(a, c))}`,
        put({
          eventName: str(a, "eventName"),
          compatibility: opt(a, "compatibility") ?? "major",
          sensitive: a.sensitive ?? {},
        }),
      ),
  },

  // --- stored events: deletion, refunds, revenue (EV-10, EV-12)
  {
    name: "delete_events",
    access: "write",
    // A dry run only counts; a real deletion cannot be undone.
    sensitiveWhen: (a) => a.dryRun !== true,
    preview: (a) =>
      `Delete stored events matching ${JSON.stringify(eventSelector(a))} for good; ` +
      "profiles, audiences and rollups are recomputed. Run with dryRun: true first to count.",
    description:
      "Delete stored events by eventId, subject (any identifier: every key of the person is " +
      "covered) or a from/to range, narrowed by propertyId and eventName. dryRun: true counts " +
      "only; a real deletion needs confirm: true.",
    inputSchema: obj({
      orgId: S.org,
      eventId: S.uuid,
      subject: S.str,
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      propertyId: S.property,
      eventName: S.str,
      dryRun: { type: "boolean" },
      confirm: S.confirm,
    }),
    run: (a, c) => {
      const q = orgQuery(orgOf(a, c), { ...eventSelector(a), dryRun: a.dryRun ? "1" : undefined });
      return mgmt(c, `/events?${q}`, { method: "DELETE" });
    },
  },
  {
    name: "refund_event",
    access: "write",
    description:
      "Refund a purchase event in full (omit amount) or in part. A purchase not stored yet gets " +
      "a pending refund that applies when it arrives; 422 when it exceeds what is left.",
    inputSchema: obj(
      {
        orgId: S.org,
        eventId: S.uuid,
        amount: { type: "string", description: 'decimal string, e.g. "12.30"' },
        currency: { type: "string", description: "ISO 4217, upper case" },
        reason: S.str,
      },
      ["eventId"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/events/refunds?${orgQuery(orgOf(a, c))}`,
        post({
          eventId: str(a, "eventId"),
          ...(opt(a, "amount") ? { amount: opt(a, "amount") } : {}),
          ...(opt(a, "currency") ? { currency: opt(a, "currency")?.toUpperCase() } : {}),
          reason: opt(a, "reason") ?? "",
        }),
      ),
  },
  {
    name: "list_refunds",
    access: "read",
    description: "Refunds recorded against purchases with their status (applied, pending, ...).",
    inputSchema: obj({ orgId: S.org, eventId: S.uuid }),
    run: (a, c) =>
      mgmt(c, `/events/refunds?${orgQuery(orgOf(a, c), { eventId: opt(a, "eventId") })}`),
  },
  {
    name: "revenue_report",
    access: "read",
    description:
      "Gross, refunded and net revenue per currency in [from, to); subject (any identifier) " +
      "gives one person's lifetime value.",
    inputSchema: obj(
      {
        orgId: S.org,
        from: { type: "string", format: "date-time" },
        to: { type: "string", format: "date-time" },
        propertyId: S.property,
        subject: S.str,
      },
      ["from", "to"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/events/revenue?${orgQuery(orgOf(a, c), {
          from: str(a, "from"),
          to: str(a, "to"),
          propertyId: opt(a, "propertyId"),
          subject: opt(a, "subject"),
        })}`,
      ),
  },

  // --- audiences
  {
    name: "list_audiences",
    access: "read",
    description:
      "List audiences (segments) of an org with their definitions, purpose and k-anonymity floor.",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`),
  },
  {
    name: "preview_audience",
    access: "read",
    description:
      "Approximate size of an unsaved audience definition (k-gated: small counts are suppressed). Use before create_audience.",
    inputSchema: obj({ orgId: S.org, definition: { type: "object" } }, ["definition"]),
    run: (a, c) =>
      mgmt(c, "/agents/preview", post({ orgId: orgOf(a, c), definition: a.definition })),
  },
  {
    name: "create_audience",
    access: "write",
    description:
      "Create an audience from a definition. Prefer draft_audience when a human should review it.",
    inputSchema: obj(
      {
        orgId: S.org,
        name: S.str,
        definition: { type: "object" },
        purpose: S.str,
        kMin: { type: "integer", minimum: 1 },
      },
      ["name", "definition"],
    ),
    run: (a, c) => {
      const { orgId: _o, ...body } = a;
      return mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`, post(body));
    },
  },
  {
    name: "update_audience",
    access: "write",
    description: "Replace an audience's name, definition, purpose and k floor.",
    inputSchema: obj(
      {
        orgId: S.org,
        id: { type: "string", format: "uuid" },
        name: S.str,
        definition: { type: "object" },
        purpose: S.str,
        kMin: { type: "integer", minimum: 1 },
      },
      ["id", "name", "definition"],
    ),
    run: (a, c) => {
      const { orgId: _o, id: _i, ...body } = a;
      return mgmt(c, `/audiences/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, put(body));
    },
  },
  {
    name: "draft_audience",
    access: "write",
    description:
      "Draft an audience from a natural-language description. Creates a DRAFT only (audited as actor=agent); a human, or a different token whose user holds the approver role, must approve it.",
    inputSchema: obj({ orgId: S.org, description: S.str }, ["description"]),
    run: (a, c) =>
      mgmt(
        c,
        "/assistant/drafts",
        post({ orgId: orgOf(a, c), description: str(a, "description") }),
      ),
  },
  {
    name: "list_audience_drafts",
    access: "read",
    description: "List audience drafts and their approval status.",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/assistant/drafts?${orgQuery(orgOf(a, c))}`),
  },

  // --- analytics
  {
    name: "query_analytics",
    access: "read",
    description:
      "Analytics: kind=series (event count over time; event, grain hour|day, default day), funnel (2-5 steps, windowSeconds), usage (events per day by outcome; days), breakdown (event split by one dimension `by`: country, source, utm_source, segment, attr.<key>, trait.<key>, flag.<key>...) or query (a full JSON query in `query`: groupBy, filters, measure; see docs/analytics.md). from/to are RFC 3339 times.",
    inputSchema: obj(
      {
        orgId: S.org,
        kind: { enum: ["series", "funnel", "usage", "breakdown", "query"] },
        by: S.str,
        query: {
          type: "object",
          description: "POST /analytics/query body (event, groupBy, filters, measure, limit)",
        },
        event: S.str,
        steps: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
        from: { type: "string", format: "date-time" },
        to: { type: "string", format: "date-time" },
        grain: { enum: ["hour", "day", "h", "d", "hourly", "daily"], default: "day" },
        windowSeconds: { type: "integer", minimum: 1 },
        days: { type: "integer", minimum: 1, maximum: 366 },
        propertyId: S.property,
      },
      ["kind"],
    ),
    run: (a, c) => {
      const org = orgOf(a, c);
      const kind = str(a, "kind");
      if (kind === "usage")
        return mgmt(
          c,
          `/usage?${orgQuery(org, {
            days: a.days === undefined ? undefined : String(a.days),
            propertyId: opt(a, "propertyId"),
          })}`,
        );
      const range = { from: opt(a, "from"), to: opt(a, "to") };
      if (kind === "series")
        return mgmt(
          c,
          `/analytics/series?${orgQuery(org, { event: str(a, "event"), grain: opt(a, "grain"), ...range })}`,
        );
      if (kind === "funnel") {
        if (!Array.isArray(a.steps) || a.steps.length < 2)
          throw new Error("steps needs 2 to 5 event names");
        return mgmt(
          c,
          `/analytics/funnel?${orgQuery(org, {
            steps: a.steps.join(","),
            windowSeconds: a.windowSeconds === undefined ? undefined : String(a.windowSeconds),
            ...range,
          })}`,
        );
      }
      if (kind === "breakdown")
        return mgmt(
          c,
          `/analytics/breakdown?${orgQuery(org, { event: opt(a, "event"), by: str(a, "by"), propertyId: opt(a, "propertyId"), ...range })}`,
        );
      if (kind === "query") {
        const q =
          a.query && typeof a.query === "object" ? (a.query as Record<string, unknown>) : {};
        return mgmt(c, `/analytics/query?${orgQuery(org)}`, {
          method: "POST",
          body: JSON.stringify({ ...range, ...q }),
        });
      }
      throw new Error("kind must be series, funnel, usage, breakdown or query");
    },
  },

  // --- flags
  {
    name: "list_flags",
    access: "read",
    description: "List feature flags and experiments of a property.",
    inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
    run: (a, c) => mgmt(c, `/flags?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`),
  },
  {
    name: "save_flag",
    access: "write",
    description:
      "Create or update a flag or experiment on a property. Changes to a prod property are refused unless confirm: true (sent as x-confirm-environment: prod).",
    inputSchema: obj(
      {
        orgId: S.org,
        propertyId: S.property,
        key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
        enabled: { type: "boolean" },
        default_variant: S.str,
        variants: {
          type: "array",
          items: obj({ key: S.str, weight: { type: "integer", minimum: 0 } }, ["key", "weight"]),
        },
        audience: { type: ["string", "null"] },
        rollout_pct: { type: "number", minimum: 0, maximum: 100 },
        confirm: S.confirm,
      },
      ["propertyId", "key", "enabled", "default_variant", "variants", "rollout_pct"],
    ),
    run: (a, c) => {
      const { orgId: _o, propertyId: _p, confirm, ...body } = a;
      return mgmt(
        c,
        `/flags?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
        put({ audience: null, ...body }),
        confirm === true ? { "x-confirm-environment": "prod" } : {},
      );
    },
  },

  // --- recommendation catalog items (REC-3)
  {
    name: "list_catalog_items",
    access: "read",
    description:
      "Page a recommendation catalog's items (catalog defaults to `default`), or one item by id.",
    inputSchema: obj({ catalog: S.str, id: S.str, cursor: S.str, limit: { type: "integer" } }),
    run: (a, c) => {
      const q = new URLSearchParams({ catalog: String(a.catalog ?? "default") });
      for (const k of ["id", "cursor", "limit"]) if (a[k] !== undefined) q.set(k, String(a[k]));
      return mgmt(c, `/catalogs/items?${q}`);
    },
  },
  {
    name: "upsert_catalog_items",
    access: "write",
    description: "Upsert 1-1000 items into a recommendation catalog. Items not sent are kept.",
    inputSchema: obj({ catalog: S.str, items: { type: "array", items: { type: "object" } } }, [
      "items",
    ]),
    run: (a, c) =>
      mgmt(
        c,
        "/catalogs/items",
        put({ catalog: a.catalog ?? "default", mode: "upsert", items: a.items }),
      ),
  },
  {
    name: "replace_catalog_items",
    access: "sensitive",
    preview: (a) =>
      `Replace catalog "${String(a.catalog ?? "default")}" with ${(a.items as unknown[] | undefined)?.length ?? 0} items: every other item is deleted.`,
    description:
      "Replace a whole recommendation catalog (any size): opens a replace session, sends the items in " +
      "chunks of 1000, then commits. Items not sent are deleted; a failure aborts with nothing deleted. Needs confirm: true.",
    inputSchema: obj(
      { catalog: S.str, items: { type: "array", items: { type: "object" } }, confirm: S.confirm },
      ["items"],
    ),
    run: async (a, c) => {
      const catalog = String(a.catalog ?? "default");
      const items = (a.items as unknown[]) ?? [];
      const { replaceId } = (await mgmt(c, "/catalogs/items/replace", post({ catalog }))) as {
        replaceId: string;
      };
      try {
        let upserted = 0;
        for (let i = 0; i < items.length; i += 1000) {
          const r = (await mgmt(
            c,
            "/catalogs/items",
            put({ catalog, mode: "replace", replaceId, items: items.slice(i, i + 1000) }),
          )) as { upserted?: number };
          upserted += r?.upserted ?? 0;
        }
        const done = (await mgmt(
          c,
          "/catalogs/items/replace/commit",
          post({ catalog, replaceId }),
        )) as {
          deleted?: number;
        };
        return { catalog, replaceId, upserted, deleted: done?.deleted ?? 0 };
      } catch (e) {
        await mgmt(c, `/catalogs/items/replace?replaceId=${encodeURIComponent(replaceId)}`, {
          method: "DELETE",
        }).catch(() => undefined);
        throw e;
      }
    },
  },

  // --- destinations (always sensitive: data leaves the platform)
  {
    name: "list_destinations",
    access: "read",
    description: "List configured destinations and the destination catalog.",
    inputSchema: obj({ orgId: S.org }),
    run: (a, c) => mgmt(c, `/destinations?${orgQuery(orgOf(a, c))}`),
  },
  {
    name: "create_destination",
    access: "sensitive",
    preview: (a) =>
      `Create destination "${String(a.name)}" (${String(a.catalogId)}): data will be sent to it.`,
    description:
      "Create a destination from the catalog. Data leaves Bivrotha, so this needs confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        catalogId: S.str,
        name: S.str,
        config: { type: "object", additionalProperties: { type: "string" } },
        confirm: S.confirm,
      },
      ["catalogId", "name", "config"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        `/destinations?${orgQuery(orgOf(a, c))}`,
        post({ catalogId: a.catalogId, name: a.name, config: a.config }),
      ),
  },
  {
    name: "update_destination",
    access: "sensitive",
    preview: (a) =>
      a.enabled !== undefined
        ? `${a.enabled ? "Enable" : "Disable"} destination ${String(a.id)}.`
        : `Change the configuration of destination ${String(a.id)}.`,
    description:
      "Change a destination's name/config, or enable/disable it (pass only enabled). Needs confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        id: S.str,
        name: S.str,
        catalogId: S.str,
        config: { type: "object", additionalProperties: { type: "string" } },
        enabled: { type: "boolean" },
        confirm: S.confirm,
      },
      ["id"],
    ),
    run: (a, c) => {
      const path = `/destinations/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`;
      if (typeof a.enabled === "boolean")
        return mgmt(c, path, { method: "PATCH", ...json({ enabled: a.enabled }) });
      if (!a.config) throw new Error("config is required (or pass enabled)");
      return mgmt(
        c,
        path,
        put({
          config: a.config,
          ...(a.name ? { name: a.name } : {}),
          ...(a.catalogId ? { catalogId: a.catalogId } : {}),
        }),
      );
    },
  },

  // --- keys
  {
    name: "list_keys",
    access: "read",
    description:
      "List server keys (bvk_) of an org or property: prefix, scopes, expiry, revocation. Secrets are never shown.",
    inputSchema: obj({ orgId: S.org, propertyId: S.property }),
    run: (a, c) => mgmt(c, `/keys?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
  },
  {
    name: "create_key",
    access: "write",
    description:
      "Issue a server key (bvk_) for a property. The secret is returned once: store it in a secret manager, never in code or chat logs.",
    inputSchema: obj(
      {
        orgId: S.org,
        propertyId: S.property,
        expiresInDays: { type: "integer", minimum: 1, maximum: 365 },
        scopes: {
          type: "array",
          items: {
            type: "string",
            enum: ["full", "ingest", "read", "read:features", "read:recommend", "read:segments"],
          },
          description: 'Permission scopes (at least one); default ["ingest"].',
        },
      },
      ["propertyId"],
    ),
    run: (a, c) =>
      mgmt(
        c,
        "/keys",
        post({
          orgId: orgOf(a, c),
          propertyId: str(a, "propertyId"),
          scopes: Array.isArray(a.scopes) && a.scopes.length ? a.scopes : ["ingest"],
          ...(a.expiresInDays ? { expiresInDays: a.expiresInDays } : {}),
        }),
      ),
  },
  {
    name: "rotate_key",
    access: "sensitive",
    preview: (a) => `Rotate key ${String(a.id)}: running services must switch to the new secret.`,
    description: "Rotate a server key; returns the new secret once. Needs confirm: true.",
    inputSchema: obj(
      {
        orgId: S.org,
        id: S.uuid,
        overlapHours: {
          type: "number",
          minimum: 0,
          maximum: 168,
          description: "Hours the old key stays valid (default 24; 0 revokes it now).",
        },
        confirm: S.confirm,
      },
      ["id"],
    ),
    run: (a, c) => {
      const q = orgQuery(orgOf(a, c));
      const o = typeof a.overlapHours === "number" ? `&overlapHours=${a.overlapHours}` : "";
      return mgmt(c, `/keys/${enc(str(a, "id"))}/rotate?${q}${o}`, { method: "POST" });
    },
  },
  {
    name: "revoke_key",
    access: "sensitive",
    preview: (a) => `Revoke key ${String(a.id)}: anything using it stops sending data at once.`,
    description: "Revoke a server key immediately. Needs confirm: true.",
    inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
    run: (a, c) =>
      mgmt(c, `/keys/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
  },
];

// ---------- modes ----------

const isSensitive = (t: Tool, a: Args) =>
  t.access === "sensitive" || (t.sensitiveWhen?.(a) ?? false);

/** Tools this configuration exposes: read-only mode, allowlist, and edge credentials. */
export function visibleTools(c: Config): Tool[] {
  return TOOLS.filter(
    (t) =>
      (!c.readOnly || t.access === "read") &&
      (!c.tools?.length || c.tools.includes(t.name)) &&
      (!t.edge || (c.apiKey && c.propertyId)),
  );
}

const annotations = (t: Tool) => ({
  readOnlyHint: t.access === "read",
  destructiveHint: t.access === "sensitive",
  openWorldHint: false,
});

// ---------- JSON-RPC ----------

type Req = { jsonrpc?: string; id?: number | string | null; method?: string; params?: unknown };
type Res = { jsonrpc: "2.0"; id: Req["id"] } & (
  | { result: unknown }
  | { error: { code: number; message: string } }
);
const reply = (
  id: Req["id"],
  r: { result: unknown } | { error: { code: number; message: string } },
): Res => ({
  jsonrpc: "2.0",
  id: id ?? null,
  ...r,
});
const text = (s: string, isError = false) => ({
  ...(isError ? { isError: true } : {}),
  content: [{ type: "text", text: s }],
});

const INSTRUCTIONS =
  "Bivrotha is a consent-first customer data platform. Start with whoami (and doctor when something does not work). Most tools take orgId; it defaults to BIVROTHA_ORG. Tools marked destructive change sharing, consent, destinations or keys: describe the change to the user and only call again with confirm: true after they agree. Never print bvk_ secrets or tokens back to the user unless they asked for them. Docs: https://bivrotha.com/llms.txt";

/** Handles one parsed JSON-RPC message; undefined for notifications. */
export async function handleMessage(req: Req, c: Config): Promise<Res | undefined> {
  if (!req || typeof req !== "object" || Array.isArray(req))
    return reply(null, { error: { code: -32600, message: "Invalid Request" } });
  if (req.id === undefined) return undefined; // notification
  const p = (req.params ?? {}) as {
    name?: string;
    arguments?: Args;
    protocolVersion?: string;
  };
  switch (req.method) {
    case "initialize": {
      const want = p.protocolVersion ?? "";
      return reply(req.id, {
        result: {
          protocolVersion: PROTOCOL_VERSIONS.includes(want) ? want : PROTOCOL_VERSIONS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: c.name ?? "bivrotha", version: VERSION },
          instructions: INSTRUCTIONS,
        },
      });
    }
    case "ping":
      return reply(req.id, { result: {} });
    case "tools/list":
      return reply(req.id, {
        result: {
          tools: visibleTools(c).map((t) => ({
            name: t.name,
            description: t.description,
            inputSchema: t.inputSchema,
            annotations: annotations(t),
          })),
        },
      });
    case "tools/call": {
      const tool = visibleTools(c).find((t) => t.name === p.name);
      if (!tool) {
        const hidden = TOOLS.some((t) => t.name === p.name);
        return reply(req.id, {
          error: {
            code: -32602,
            message: hidden
              ? `Tool ${p.name} is not available in this mode (read-only, allowlist or missing edge key)`
              : `Unknown tool ${p.name}`,
          },
        });
      }
      const args = p.arguments ?? {};
      if (isSensitive(tool, args) && args.confirm !== true)
        return reply(req.id, {
          result: text(
            JSON.stringify(
              {
                confirmationRequired: true,
                tool: tool.name,
                change: tool.preview?.(args) ?? `Run ${tool.name}.`,
                next: "Describe this change to the user. Only if they agree, call the tool again with the same arguments and confirm: true.",
              },
              null,
              2,
            ),
          ),
        });
      try {
        const out = await tool.run(args, c);
        return reply(req.id, { result: text(JSON.stringify(out, null, 2)) });
      } catch (e) {
        return reply(req.id, { result: text((e as Error).message, true) });
      }
    }
    default:
      return reply(req.id, { error: { code: -32601, message: `Method not found: ${req.method}` } });
  }
}

/** Single message or batch (array); undefined when nothing needs a reply. */
export async function handleJson(body: unknown, c: Config): Promise<Res | Res[] | undefined> {
  if (Array.isArray(body)) {
    if (!body.length) return reply(null, { error: { code: -32600, message: "Invalid Request" } });
    const out = (await Promise.all(body.map((m) => handleMessage(m as Req, c)))).filter(
      (r): r is Res => r !== undefined,
    );
    return out.length ? out : undefined;
  }
  return handleMessage(body as Req, c);
}

/** stdio transport: one JSON message per line. Returns the serialized response, or undefined. */
export async function handleLine(line: string, c: Config): Promise<string | undefined> {
  let body: unknown;
  try {
    body = JSON.parse(line);
  } catch {
    return JSON.stringify(reply(null, { error: { code: -32700, message: "Parse error" } }));
  }
  const r = await handleJson(body, c);
  return r === undefined ? undefined : JSON.stringify(r);
}
