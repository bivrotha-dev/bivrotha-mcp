/**
 * What the tool files share: argument readers, input-schema pieces, the management and edge HTTP
 * calls (with the configured credentials), and the pure parts of explain/doctor.
 * Files in this directory that start with "_" are not tools (scripts/gen-tools.mjs skips them).
 * server.ts and the files here import each other with ".ts": the app's bundler imports server.ts
 * from source and does not map ".js" to a .ts file.
 */

import { apiVersionHeader } from "../version.ts";
import { quotaLine } from "./_quota.ts";
import { hintFor } from "./_rules.ts";
import type { Args, Config } from "./_types.ts";

export const str = (a: Args, k: string): string => {
  const v = a[k];
  if (typeof v !== "string" || !v) throw new Error(`${k} is required`);
  return v;
};
export const opt = (a: Args, k: string): string | undefined =>
  typeof a[k] === "string" && a[k] ? (a[k] as string) : undefined;
/** Org from the argument or the configured default. */
export const orgOf = (a: Args, c: Config): string => {
  const v = opt(a, "orgId") ?? c.orgId;
  if (!v) throw new Error("orgId is required (or set BIVROTHA_ORG)");
  return v;
};
/** The API has two org parameter spellings (spec C5); send both. */
export const orgQuery = (org: string, extra: Record<string, string | undefined> = {}) => {
  const q = new URLSearchParams({ orgId: org, org });
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== "") q.set(k, v);
  return q;
};
export const enc = encodeURIComponent;
export const strs = { type: "array", items: { type: "string" } };
/** A string-array argument as a comma list, or undefined when absent or empty. */
export const list = (a: Args, k: string): string | undefined =>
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
    source: opt(a, "source"),
    importId: opt(a, "importId"),
  };
  if (sel.source && !sel.subject && !(sel.from && sel.to))
    throw new Error("source needs from and to, or subject");
  if (!sel.eventId && !sel.subject && !sel.importId && !(sel.from && sel.to))
    throw new Error("give eventId, subject, importId, or from and to");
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

export const obj = (props: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties: props,
  required,
});
export const S = {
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
    description:
      "Kept for compatibility, and not enough on its own: send the confirmationToken from the confirmationRequired answer once the user agreed",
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
  if (status === 409 && j.error === "approval_not_approved")
    return "approval_not_approved: the approval for this change is still pending or was rejected. A second member must approve it (dashboard, or POST /config/approvals/{id}); do not retry until they have.";
  if (
    status === 409 &&
    (j.error === "approval_digest_mismatch" || j.error === "approval_scope_mismatch")
  )
    return `${j.error}: the approval on file covers a different change than this one. Call the tool again without it to file a new request for exactly this change.`;
  if (status === 403 && j.error === "redacted_token_no_export")
    return "redacted_token_no_export: this token hides personal data, so file exports (account, warehouse, audience, audit) are refused. Tell the user; use a token created without redact for exports.";
  if (status === 403 && j.error === "redacted_token_no_secrets")
    return "redacted_token_no_secrets: this token hides personal data, so it cannot create or change keys, destinations, webhooks or other routes that hold secrets. Tell the user; use a token created without redact.";
  const quota = status === 429 ? quotaLine(j) : undefined;
  if (quota) return `quota_exceeded: ${quota}. Not a rate limit: do not retry before the reset.`;
  if (status === 429)
    return "rate_limited: this token's per-minute limit is used up (see whoami requestsPerMinute). Wait the Retry-After seconds, then retry; do not loop.";
  if (status === 403 && typeof j.error === "string")
    return j.error === "server_only"
      ? "server_only: this call needs a server key (bvk_ secret), or a visitor token for a known subject. Do not retry with the same key."
      : `${j.error}: ${j.message ?? "not allowed with this token or key"}`;
  return undefined;
}

/** The `error` code of a JSON error body, when it has one. */
function bodyCode(body: string): string | undefined {
  try {
    const e = (JSON.parse(body) as { error?: unknown } | null)?.error;
    return typeof e === "string" ? e : undefined;
  } catch {
    return undefined;
  }
}

export class HttpError extends Error {
  /** API error code (body.error), or invalid_cursor for that field rule. */
  readonly code: string | undefined;
  /** Whether the same call can succeed later: the body's `retryable`, else 408/429/5xx. */
  readonly retryable: boolean;
  /** Seconds to wait before trying again, when the body or Retry-After says so. */
  readonly retryAfter: number | undefined;
  /** The body's next step (DX-91): the call, command or page that fixes the error. */
  readonly fix: { cli?: string; api?: object; docs: string } | undefined;
  constructor(
    readonly status: number,
    readonly body: string,
    retryAfterHeader?: string | null,
  ) {
    // the code leads the message, as the shared management conformance suite expects: `HTTP 409: not_exportable`
    const hint = errorHint(status, body) ?? bodyCode(body);
    super(`HTTP ${status}: ${hint ? `${hint} ` : ""}${body.slice(0, 500)}`);
    this.code = hint?.split(":")[0]?.split(" ")[0];
    let j: { retryable?: unknown; retryAfter?: unknown; fix?: unknown } = {};
    try {
      const parsed: unknown = JSON.parse(body);
      if (parsed && typeof parsed === "object") j = parsed as typeof j;
    } catch {
      // not JSON (a proxy's page): the status decides
    }
    this.retryable =
      typeof j.retryable === "boolean"
        ? j.retryable
        : status === 408 || status === 429 || status >= 500;
    const wait = [j.retryAfter, Number(retryAfterHeader)].find(
      (n): n is number => typeof n === "number" && n > 0,
    );
    this.retryAfter = wait;
    const fix = j.fix as { docs?: unknown } | null | undefined;
    this.fix = typeof fix?.docs === "string" ? (j.fix as HttpError["fix"]) : undefined;
  }
}

/** The edge routes that answer ?dryRun=1 (DX-74); the edge ignores the flag anywhere else, so a write there would run. */
const EDGE_DRY_RUN = new Set(["/v1/events", "/v1/batch", "/v1/alias"]);
const isDryRun = (c: Config, init: RequestInit) =>
  c.dryRun === true && !["GET", "HEAD"].includes((init.method ?? "GET").toUpperCase());

export async function call(c: Config, url: string, init: RequestInit): Promise<unknown> {
  const dry = isDryRun(c, init);
  if (dry) {
    const path = new URL(url).pathname;
    // Refuse before sending: an edge route without dry-run support would write for real.
    if (!path.startsWith("/api/v1/") && !EDGE_DRY_RUN.has(path))
      throw new Error(`dry run is not available for ${path}: nothing was sent`);
    if (!/[?&]dryRun=/.test(url)) url += `${url.includes("?") ? "&" : "?"}dryRun=1`;
  }
  const res = await (c.fetch ?? fetch)(url, init);
  const text = await res.text();
  if (!res.ok) throw new HttpError(res.status, text, res.headers.get("retry-after"));
  if (dry && !/\bdry-run\b/.test(res.headers.get("preference-applied") ?? ""))
    throw new Error(
      "dry run not honoured: the server did not answer with Preference-Applied: dry-run, so the call may have run for real. Check the current state before trying again.",
    );
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
/** DX-87: the list paths (listPages) ask for the `{items, total, nextCursor}` envelope; other reads keep the shape their tool parses. */
export const LIST_ACCEPT = "application/vnd.bivrotha.list+json, application/json;q=0.9";

export const mgmt = (
  c: Config,
  path: string,
  init: RequestInit = {},
  extra: Record<string, string> = {},
) => {
  if (!c.token) throw new Error("BIVROTHA_TOKEN is not set (or run: bivrotha login)");
  // OP-12: the environment data space of the call (a path that names its own `environment` keeps it)
  if (c.environment && c.environment !== "prod" && !/[?&]environment=/.test(path))
    path += `${path.includes("?") ? "&" : "?"}environment=${c.environment}`;
  return call(c, `${c.apiUrl}/api/v1${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${c.token}`,
      ...apiVersionHeader(),
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...extra,
    },
  });
};
/** The test-mode switch of the edge tools: `test: true` in the arguments marks the call as a test call. */
export const testFlag = {
  type: "boolean",
  description:
    "Test mode: the edge keeps the call out of profiles, destinations and billing (X-Bivrotha-Test)",
};
export const edge = (c: Config, path: string, init: RequestInit = {}, test = false) => {
  if (!c.apiKey || !c.propertyId)
    throw new Error("BIVROTHA_API_KEY (bvk_ secret) and BIVROTHA_PROPERTY_ID must be set");
  return call(c, `${c.edgeUrl}${path}`, {
    ...init,
    headers: {
      "x-bivrotha-property": c.propertyId,
      "x-bivrotha-secret": c.apiKey,
      ...apiVersionHeader(),
      ...(test ? { "x-bivrotha-test": "1" } : {}),
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
  });
};
export const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });
export const post = (body: unknown): RequestInit => ({ method: "POST", ...json(body) });
export const put = (body: unknown): RequestInit => ({ method: "PUT", ...json(body) });

/** One page as the API returns it, or (all) every page's items until nextCursor is null, up to max. */
export async function listPages(
  c: Config,
  path: string,
  q: URLSearchParams,
  all: boolean,
  max = 1000,
): Promise<unknown> {
  const asList = { accept: LIST_ACCEPT };
  if (!all) return mgmt(c, `${path}?${q}`, {}, asList);
  const items: unknown[] = [];
  let total: unknown;
  for (;;) {
    const j = (await mgmt(c, `${path}?${q}`, {}, asList)) as
      | Record<string, unknown>
      | unknown[]
      | null;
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
        hintFor(rej.reason) ??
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

export const DAY = 86_400_000;
export const domainNote = (d: string[] | undefined) =>
  d?.length ? `verified domains: ${d.join(", ")}` : "no verified domain (browser keys refused)";

export async function doctor(a: Args, c: Config): Promise<unknown> {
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
  // 5. ingest lag (EV-36): the edge's public status, no key. An edge without the field, or none
  // reachable, adds no check: the lag is advice, never a reason to fail.
  const lag = await ingestCheck(c);
  if (lag) add("ingest", lag.status, lag.detail);
  return summarize(checks);
}

type IngestStatus = {
  components?: { ingest?: string };
  ingest?: {
    lagMsP50: number | null;
    lagMsP95: number | null;
    queued: number;
    oldestQueuedMs: number;
  };
};

const seconds = (ms: number | null) => (ms === null ? "none" : `${(ms / 1000).toFixed(1)}s`);

/** The ingest line of doctor from GET /v1/status: p50, p95, events waiting and how long the oldest has. */
export function ingestLine(st: IngestStatus): Pick<Check, "status" | "detail"> | undefined {
  const i = st.ingest;
  if (!i) return undefined;
  const delayed = st.components?.ingest === "delayed";
  return {
    status: delayed ? "warn" : "ok",
    detail:
      `p50 ${seconds(i.lagMsP50)}, p95 ${seconds(i.lagMsP95)} over the last 5 minutes; ` +
      `${i.queued} waiting${i.queued ? `, the oldest for ${seconds(i.oldestQueuedMs)}` : ""}` +
      (delayed ? ": events wait more than a minute for the engine; check the engine" : ""),
  };
}

async function ingestCheck(c: Config): Promise<Pick<Check, "status" | "detail"> | undefined> {
  try {
    return ingestLine((await call(c, `${c.edgeUrl}/v1/status`, {})) as IngestStatus);
  } catch {
    return undefined;
  }
}

/** Tool arguments -> the edge-shaped lookalike request (docs/specs/design/lookalike.md section 5). */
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

export const testEnvelope = (
  event: string,
  props: unknown,
  subject: string,
  eventId = uuidv7(),
) => ({
  // Envelope per proto/bivrotha/event/v1 (protojson); the edge fills tenant/property from the key.
  eventId,
  eventName: event,
  occurredAt: new Date().toISOString(),
  subject: { propertyIdScoped: subject },
  purposes: ["PURPOSE_ANALYTICS"],
  attributes: props ?? {},
});
