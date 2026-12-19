/**
 * Bivrotha MCP server: JSON-RPC 2.0 tools over the management API and the edge. No SDK dependency.
 * This file is the one entry point: the stdio binary (bin.ts) and the hosted endpoint (app /mcp) both
 * import it. It holds the protocol, the modes and the dispatch; each tool is one file in tools/ that
 * exports `tool`, listed in tools/index.generated.ts by scripts/gen-tools.mjs (no edit here to add one).
 */
import {
  argsHash,
  boundArgs,
  CONFIRMATION_TTL_S,
  issueToken,
  REDEEM_TEXT,
  redeemToken,
  runWithApproval,
} from "./tools/_confirm.ts";
import { type HttpError, mgmt } from "./tools/_lib.ts";
import type { Args, Config, Tool } from "./tools/_types.ts";
import { TOOLS } from "./tools/index.generated.ts";
import { TOOL_SINCE } from "./tools-since.ts";
import { VERSION } from "./version.ts";

export { VERSION };
export const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

// Canonical JSON and its sha256 (the same rule as the CLI's planDigest) for the config and policy packages.
export {
  approvalDigest,
  argsHash,
  canonicalHash,
  canonicalJson,
  newConfirmationToken,
  sha256Hex,
} from "./tools/_confirm.ts";
// The shared helpers live in tools/_lib.ts (tool files import them from there); these stay exported here.
export {
  type Check,
  errorHint,
  eventSelector,
  explainVerdict,
  HttpError,
  lookalikeQuery,
  summarize,
  uuidv7,
} from "./tools/_lib.ts";
export { fixFor, hintFor, lookupRule, type RuleEntry } from "./tools/_rules.ts";
// Config, Access, Args and Tool are declared in tools/_types.ts (tool files import them from there,
// so nothing in tools/ imports this file).
export type {
  Access,
  Args,
  Config,
  ConfirmationRecord,
  ConfirmationStore,
  ElicitRequest,
  ElicitResult,
  Tool,
} from "./tools/_types.ts";
export { TOOLS };

// ---------- modes ----------

/** A tool that declares its own `dryRun` (delete_events, event_exclude) keeps its own meaning of it. */
const ownDryRun = (t: Tool) =>
  "dryRun" in ((t.inputSchema as { properties?: object }).properties ?? {});

/** A call of a write or sensitive tool with `dryRun: true` (DX-74): it changes nothing, so it needs no confirmation. */
export const isDryRun = (t: Tool, a: Args) =>
  a.dryRun === true && t.access !== "read" && !ownDryRun(t);

/** A bare confirm: true counts too: the model must not be able to switch a gate off by setting it. */
export const isSensitive = (t: Tool, a: Args) =>
  !isDryRun(t, a) &&
  (t.access === "sensitive" || (t.sensitiveWhen?.(a) ?? false) || a.confirm === true);

/** Whether a message is a tools/call that will ask for confirmation (the hosted endpoint then streams). */
export function wantsConfirmation(msg: unknown, c: Config): boolean {
  const m = msg as Req | undefined;
  if (!m || Array.isArray(m) || m.method !== "tools/call" || m.id === undefined) return false;
  const p = (m.params ?? {}) as { name?: string; arguments?: Args };
  const tool = visibleTools(c).find((t) => t.name === p.name);
  const a = p.arguments ?? {};
  return !!tool && isSensitive(tool, a) && typeof a.confirmationToken !== "string";
}

/** Tools this configuration exposes: read-only mode, allowlist, and edge credentials. */
export function visibleTools(c: Config): Tool[] {
  return TOOLS.filter(
    (t) =>
      (!c.readOnly || t.access === "read") &&
      (!c.tools?.length || c.tools.includes(t.name)) &&
      (!t.edge || (c.apiKey && c.propertyId)),
  );
}

const CONFIRMATION_TOKEN = {
  type: "string",
  description:
    "Single-use token (bvc_...) from the confirmationRequired answer; send it only after the user has agreed to exactly that change",
};
/** Tools that can be sensitive take the token (they already take confirm, or are sensitive). */
const withToken = (t: Tool) => {
  const props = (t.inputSchema as { properties?: Record<string, unknown> }).properties;
  if (!props || !(t.access === "sensitive" || t.sensitiveWhen || "confirm" in props))
    return t.inputSchema;
  return { ...t.inputSchema, properties: { ...props, confirmationToken: CONFIRMATION_TOKEN } };
};

const DRY_RUN = {
  type: "boolean",
  description:
    "Validate and return the diff, needed approval/plan and audit entry; changes nothing. Needs no confirmation.",
};
/** Every write or sensitive tool takes dryRun, in one place (a tool that declares its own keeps it). */
const withDryRun = (t: Tool, schema: Record<string, unknown>) =>
  t.access === "read" || ownDryRun(t)
    ? schema
    : {
        ...schema,
        properties: { ...(schema.properties as Record<string, unknown>), dryRun: DRY_RUN },
      };

// APIs that reported capabilities.dryRun in this process; a dry run is sent only to one of them.
const dryRunApis = new Set<string>();

/**
 * The safety gate of a dry run: an API older than DX-86 ignores ?dryRun=1 and would write for real,
 * so before the first dry-run call GET /agents/me must say capabilities.dryRun is true.
 * Returns the refusal text, or undefined when the dry run may go ahead.
 */
async function dryRunRefusal(c: Config): Promise<string | undefined> {
  if (dryRunApis.has(c.apiUrl)) return undefined;
  if (!c.token)
    return "this API does not support dry runs, or cannot be checked without BIVROTHA_TOKEN: nothing was sent";
  const me = (await mgmt(c, "/agents/me")) as { capabilities?: { dryRun?: boolean } } | null;
  if (me?.capabilities?.dryRun !== true)
    return "this API does not support dry runs: nothing was sent";
  dryRunApis.add(c.apiUrl);
  return undefined;
}

/** `since` (DX-101) is the release that added the tool, from tools-since.ts; "unreleased" is the next one. */
const annotations = (t: Tool) => ({
  readOnlyHint: t.access === "read",
  destructiveHint: t.access === "sensitive",
  openWorldHint: false,
  ...(TOOL_SINCE[t.name] ? { since: TOOL_SINCE[t.name] } : {}),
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

/**
 * A tool's error. An HTTP error also says whether the same call can work later (`retryable`, in
 * `structuredContent` and in the text) and how long to wait (`retryAfter`), so an agent knows
 * whether to try again or to change the call (DX-81). When the code has a next step the error
 * carries `fix` (DX-91): it is appended as JSON, and in `structuredContent`, so an agent can make
 * the call. A fix that widens access (an origin, the prod confirmation) is only a suggestion: the
 * tool that makes the write keeps its own confirmation step.
 */
const failure = (e: unknown) => {
  const { retryable, retryAfter, fix } = e as Partial<HttpError>;
  const message = (e as Error).message;
  if (typeof retryable !== "boolean") return text(message, true);
  const wait = retryAfter ? `, wait ${retryAfter} s` : "";
  const note = retryable ? `retryable${wait}` : "not retryable";
  const next = fix ? `\nnext: ${JSON.stringify(fix)}` : "";
  return {
    ...text(`${message}\n(${note})${next}`, true),
    structuredContent: {
      retryable,
      ...(retryAfter ? { retryAfter } : {}),
      ...(fix ? { fix } : {}),
    },
  };
};

const INSTRUCTIONS =
  "Bivrotha is a consent-first customer data platform. Start with whoami (and doctor when something does not work). Most tools take orgId; it defaults to BIVROTHA_ORG. Tools marked destructive change sharing, consent, destinations or keys: describe the change to the user and only call again with the confirmationToken from the answer after they agree (a bare confirm: true is refused). Never print bvk_ secrets or tokens back to the user unless they asked for them. Docs: https://bivrotha.com/llms.txt";

/** Asks the user through the client; undefined when the client cannot be asked right now (timeout, transport error). */
async function ask(tool: Tool, a: Args, c: Config): Promise<"accepted" | "declined" | undefined> {
  try {
    const r = await c.elicit?.({
      message: tool.preview?.(a) ?? `Run ${tool.name}.`,
      requestedSchema: {
        type: "object",
        properties: { approve: { type: "boolean", title: "Apply this change" } },
        required: ["approve"],
      },
      tool: tool.name,
      argsHash: await argsHash(a),
    });
    if (!r) return undefined;
    return r.action === "accept" && r.content?.approve === true ? "accepted" : "declined";
  } catch {
    return undefined;
  }
}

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
            inputSchema: withDryRun(t, withToken(t)),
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
      if (isDryRun(tool, args)) {
        try {
          const refusal = await dryRunRefusal(c);
          if (refusal) return reply(req.id, { result: text(refusal, true) });
          // Not through runWithApproval: a dry run must not file an approval request.
          const out = await tool.run(boundArgs(args), { ...c, dryRun: true });
          return reply(req.id, {
            result: {
              content: [
                { type: "text", text: JSON.stringify(out, null, 2) },
                { type: "text", text: "To apply: call again without dryRun" },
              ],
            },
          });
        } catch (e) {
          return reply(req.id, { result: failure(e) });
        }
      }
      let runArgs = args;
      if (isSensitive(tool, args)) {
        const token = typeof args.confirmationToken === "string" ? args.confirmationToken : "";
        let confirmed = false;
        if (token) {
          const err = await redeemToken(c, token, tool.name, args);
          if (err) return reply(req.id, { result: text(REDEEM_TEXT[err], true) });
          confirmed = true;
        } else if (c.elicit) {
          const answer = await ask(tool, args, c);
          if (answer === "declined")
            return reply(req.id, { result: text("Declined by the user.", true) });
          confirmed = answer === "accepted";
        }
        if (!confirmed)
          return reply(req.id, {
            result: text(
              JSON.stringify(
                {
                  confirmationRequired: true,
                  tool: tool.name,
                  change: tool.preview?.(args) ?? `Run ${tool.name}.`,
                  confirmationToken: await issueToken(c, tool.name, args),
                  expiresInSeconds: CONFIRMATION_TTL_S,
                  next: "Describe this change to the user. Only if they agree, call the tool again with the same arguments plus this confirmationToken. It works once, for these arguments only.",
                },
                null,
                2,
              ),
            ),
          });
        runArgs = { ...boundArgs(args), confirm: true };
      } else if ("confirmationToken" in args) runArgs = boundArgs(args);
      try {
        const out = await runWithApproval(tool, runArgs, c);
        return reply(req.id, { result: text(JSON.stringify(out, null, 2)) });
      } catch (e) {
        return reply(req.id, { result: failure(e) });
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
