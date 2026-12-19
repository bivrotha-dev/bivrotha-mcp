/**
 * Bivrotha MCP server: JSON-RPC 2.0 tools over the management API and the edge. No SDK dependency.
 * This file is the one entry point: the stdio binary (bin.ts) and the hosted endpoint (app /mcp) both
 * import it. It holds the protocol, the modes and the dispatch; each tool is one file in tools/ that
 * exports `tool`, listed in tools/index.generated.ts by scripts/gen-tools.mjs (no edit here to add one).
 */
import type { Args, Config, Tool } from "./tools/_types.js";
import { TOOLS } from "./tools/index.generated.js";
import { VERSION } from "./version.js";

export { VERSION };
export const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

// The shared helpers live in tools/_lib.ts (tool files import them from there); these stay exported here.
export {
  type Check,
  errorHint,
  eventSelector,
  explainVerdict,
  HttpError,
  lookalikeQuery,
  REASON_HINTS,
  summarize,
  uuidv7,
} from "./tools/_lib.js";
// Config, Access, Args and Tool are declared in tools/_types.ts (tool files import them from there,
// so nothing in tools/ imports this file).
export type { Access, Args, Config, Tool } from "./tools/_types.js";
export { TOOLS };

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
