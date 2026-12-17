/** Hand-written MCP (JSON-RPC 2.0 over stdio, newline-delimited). No SDK dependency. */
export interface Config {
  /** Management API origin (the app), e.g. https://app.example.com */
  apiUrl: string;
  /** Edge origin for events and features. */
  edgeUrl: string;
  /** Bearer token for the management API. */
  token?: string | undefined;
  /** Property/server API key for the edge. */
  apiKey?: string | undefined;
  /** Property id the bvk_ secret belongs to (server calls send X-Bivrotha-Property + X-Bivrotha-Secret). */
  propertyId?: string | undefined;
  fetch?: typeof fetch;
}

interface Tool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run(a: Record<string, unknown>, c: Config): Promise<unknown>;
}

const str = (a: Record<string, unknown>, k: string): string => {
  const v = a[k];
  if (typeof v !== "string" || !v) throw new Error(`${k} is required`);
  return v;
};
/** UUIDv7 (RFC 9562), required by the edge envelope validation. */
export function uuidv7(now = Date.now()): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  for (let i = 0; i < 6; i++) b[i] = Math.floor(now / 2 ** (8 * (5 - i))) & 0xff;
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x70;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const obj = (props: Record<string, unknown>, required: string[]) => ({
  type: "object",
  properties: props,
  required,
});

async function call(c: Config, url: string, init: RequestInit): Promise<unknown> {
  const res = await (c.fetch ?? fetch)(url, init);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}
const mgmt = (c: Config, path: string, init: RequestInit = {}) => {
  if (!c.token) throw new Error("BIVROTHA_TOKEN is not set");
  return call(c, `${c.apiUrl}/api/v1${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${c.token}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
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

export const TOOLS: Tool[] = [
  {
    name: "register_property",
    description: "Register a new property (site/app) in an organization.",
    inputSchema: obj(
      {
        orgId: { type: "string", format: "uuid" },
        nicheNode: {
          type: "string",
          description: "Taxonomy node id from GET /api/v1/network/taxonomy, e.g. commerce.fashion",
        },
        sharingMode: {
          enum: ["private", "network", "collab"],
          description:
            "private: nothing leaves the org. network: consenting visitors' scored interests cross; get cold-start interests, lookalikes, benchmarks. collab: network plus clean rooms you approve. See /docs/network",
        },
      },
      ["orgId"],
    ),
    run: (a, c) =>
      mgmt(c, "/properties", {
        method: "POST",
        body: JSON.stringify({
          orgId: str(a, "orgId"),
          ...(a.nicheNode ? { nicheNode: a.nicheNode } : {}),
          ...(a.sharingMode ? { sharingMode: a.sharingMode } : {}),
        }),
      }),
  },
  {
    name: "send_test_event",
    description: "Send one test event through the edge to validate a schema and key.",
    inputSchema: obj(
      {
        event: { type: "string" },
        props: { type: "object" },
        accountId: { type: "string" },
      },
      ["event"],
    ),
    run: (a, c) =>
      edge(c, "/v1/events", {
        method: "POST",
        // Envelope per proto/bivrotha/event/v1 (protojson); the edge fills tenant/property from the key.
        body: JSON.stringify({
          eventId: uuidv7(),
          eventName: str(a, "event"),
          occurredAt: new Date().toISOString(),
          subject: {
            propertyIdScoped: `mcp-test-${crypto.randomUUID()}`,
            ...(a.accountId ? { accountId: a.accountId } : {}),
          },
          purposes: ["PURPOSE_ANALYTICS"],
          attributes: a.props ?? {},
        }),
      }),
  },
  {
    name: "list_schemas",
    description: "List event schemas in the registry, or fetch one by event name.",
    inputSchema: obj({ orgId: { type: "string", format: "uuid" }, event: { type: "string" } }, [
      "orgId",
    ]),
    run: (a, c) => {
      const q = new URLSearchParams({ orgId: str(a, "orgId") });
      if (typeof a.event === "string") q.set("event", a.event);
      return mgmt(c, `/schemas?${q}`);
    },
  },
  {
    name: "get_features",
    description: "Read profile features for a subject under a purpose.",
    inputSchema: obj(
      {
        subject: { type: "string" },
        names: { type: "array", items: { type: "string" } },
        purpose: { type: "string" },
      },
      ["subject", "purpose"],
    ),
    run: (a, c) => {
      const q = new URLSearchParams({ purpose: str(a, "purpose") });
      if (Array.isArray(a.names) && a.names.length) q.set("keys", a.names.join(","));
      return edge(c, `/v1/profiles/${encodeURIComponent(str(a, "subject"))}/features?${q}`);
    },
  },
  {
    name: "draft_audience",
    description:
      "Draft an audience from a natural-language description. Creates a DRAFT only (audited as actor=agent); a human, or a different token whose user holds the approver role, must approve it.",
    inputSchema: obj(
      { orgId: { type: "string", format: "uuid" }, description: { type: "string" } },
      ["orgId", "description"],
    ),
    run: (a, c) =>
      mgmt(c, "/assistant/drafts", {
        method: "POST",
        body: JSON.stringify({ orgId: str(a, "orgId"), description: str(a, "description") }),
      }),
  },
  {
    name: "list_audience_drafts",
    description: "List audience drafts and their approval status.",
    inputSchema: obj({ orgId: { type: "string", format: "uuid" } }, ["orgId"]),
    run: (a, c) => mgmt(c, `/assistant/drafts?${new URLSearchParams({ orgId: str(a, "orgId") })}`),
  },
];

type Req = { jsonrpc?: string; id?: number | string | null; method?: string; params?: unknown };
const reply = (
  id: Req["id"],
  r: { result: unknown } | { error: { code: number; message: string } },
) => JSON.stringify({ jsonrpc: "2.0", id: id ?? null, ...r });

/** Returns the serialized response, or undefined for notifications. */
export async function handleLine(line: string, c: Config): Promise<string | undefined> {
  let req: Req;
  try {
    req = JSON.parse(line) as Req;
  } catch {
    return reply(null, { error: { code: -32700, message: "Parse error" } });
  }
  if (req.id === undefined) return undefined; // notification
  const p = (req.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
  switch (req.method) {
    case "initialize":
      return reply(req.id, {
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "bivrotha", version: "0.1.0" },
        },
      });
    case "ping":
      return reply(req.id, { result: {} });
    case "tools/list":
      return reply(req.id, {
        result: {
          tools: TOOLS.map(({ name, description, inputSchema }) => ({
            name,
            description,
            inputSchema,
          })),
        },
      });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === p.name);
      if (!tool)
        return reply(req.id, { error: { code: -32602, message: `Unknown tool ${p.name}` } });
      try {
        const out = await tool.run(p.arguments ?? {}, c);
        return reply(req.id, {
          result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] },
        });
      } catch (e) {
        return reply(req.id, {
          result: { isError: true, content: [{ type: "text", text: (e as Error).message }] },
        });
      }
    }
    default:
      return reply(req.id, { error: { code: -32601, message: `Method not found: ${req.method}` } });
  }
}
