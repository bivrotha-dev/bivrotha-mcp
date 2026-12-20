/**
 * Bivrotha MCP server: JSON-RPC 2.0 tools over the management API and the edge. No SDK dependency.
 * This file is the one entry point: the stdio binary (bin.ts) and the hosted endpoint (app /mcp) both
 * import it. It holds the protocol, the modes and the dispatch; each tool is one file in tools/ that
 * exports `tool`, listed in tools/index.generated.ts by scripts/gen-tools.mjs (no edit here to add one).
 */

import { OUTPUTS } from "./outputs.generated.ts";
import { getPrompt, PROMPTS } from "./prompts.ts";
import { DOCS_URI, listDocResources, readDocResource } from "./resources.ts";
import {
  argsHash,
  boundArgs,
  CONFIRMATION_TTL_S,
  issueToken,
  REDEEM_TEXT,
  redeemToken,
  runWithApproval,
} from "./tools/_confirm.ts";
import { EXPIRED, introspectGroup } from "./tools/_group.ts";
import { type HttpError, mgmt } from "./tools/_lib.ts";
import {
  type Args,
  type Config,
  type GroupInfo,
  TOOLSETS,
  type Tool,
  type Toolset,
} from "./tools/_types.ts";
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
export { TOOLS, TOOLSETS };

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

/** The toolset a tool is served in; a tool that names none is core, which is always served. */
export const toolsetOf = (t: Tool): Toolset => t.toolset ?? "core";

/** The names in `names` that are not a toolset (DX-75); the transports refuse a connection that names one. */
export const unknownToolsets = (names: readonly string[]): string[] =>
  names.filter((n) => !(TOOLSETS as readonly string[]).includes(n));

/** A comma list of toolsets (BIVROTHA_MCP_TOOLSETS, ?toolsets=) as names; empty when none is given. */
export const parseToolsets = (v: string | null | undefined): string[] =>
  (v ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

export { introspectGroup };

/** Whether the group token's identity is known and has not ended (MK-97). */
export const groupLive = (c: Config, now = Date.now()): boolean =>
  !!c.groupInfo && Date.parse(c.groupInfo.expiresAt) > now;

/**
 * Group mode (MK-97): a tool is served when it is marked `group` and the token holds the scope it
 * needs; outside group mode a `groupOnly` tool is not served (it has no group to act for).
 *
 * There is no separate capability probe of GET /v1/limits: the group analytics routes are served by
 * the same edge release as GET /v1/group-tokens/me, and a group connection serves nothing until that
 * route has accepted the token (`inGroupMode`), so a tool is never listed against an edge without them.
 */
const groupServes = (t: Tool, c: Config): boolean =>
  c.groupToken
    ? t.group === true &&
      groupLive(c) &&
      (t.groupScope === undefined || (c.groupInfo?.scopes ?? []).includes(t.groupScope))
    : t.groupOnly !== true;

/** Tools this configuration exposes: group mode, read-only mode, allowlist, toolsets (core always), and edge credentials. */
export function visibleTools(c: Config): Tool[] {
  return TOOLS.filter(
    (t) =>
      groupServes(t, c) &&
      (!c.readOnly || t.access === "read") &&
      (!c.tools?.length || c.tools.includes(t.name)) &&
      (!c.toolsets?.length || toolsetOf(t) === "core" || c.toolsets.includes(toolsetOf(t))) &&
      (!t.edge || (c.apiKey && c.propertyId)),
  );
}

/** The toolsets this configuration serves: core, and the ones asked for, or every one when none is. */
const servedToolsets = (c: Config): string[] =>
  c.toolsets?.length
    ? TOOLSETS.filter((n) => n === "core" || c.toolsets?.includes(n))
    : [...TOOLSETS];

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

/** OP-12: the environment data space a call reads and writes. */
const ENV_SPACE = {
  type: "string",
  enum: ["prod", "staging", "dev"],
  description:
    "Environment data space of the call: prod (default), staging or dev. An org with environment isolation keeps the profiles, audiences, schemas, models and analytics of its staging and dev properties apart from production; defaults to BIVROTHA_ENV_SPACE.",
};
/** A tool that takes an org and has no `environment` of its own (a property's environment is not a space). */
const takesSpace = (t: Tool) => {
  const props = (t.inputSchema as { properties?: Record<string, unknown> }).properties;
  return Boolean(props && "orgId" in props && !("environment" in props));
};
/** Every org-scoped tool takes `environment`, in one place. */
const withSpace = (t: Tool, schema: Record<string, unknown>) =>
  takesSpace(t)
    ? {
        ...schema,
        properties: { ...(schema.properties as Record<string, unknown>), environment: ENV_SPACE },
      }
    : schema;
/** The config of one call: the tool's `environment` argument picks the data space for it. */
const spaceOf = (t: Tool, a: Record<string, unknown>, c: Config): Config => {
  const v = a.environment;
  // a tool without an org (whoami, doctor, docs) never reads a space
  if (!takesSpace(t)) return { ...c, environment: undefined };
  if (v === undefined) return c;
  if (v !== "prod" && v !== "staging" && v !== "dev")
    throw new Error("environment is prod, staging or dev");
  return { ...c, environment: v };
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

/**
 * The MCP hints (DX-76). destructiveHint is true only for a tool that deletes or overwrites; it is
 * not the same as access: sensitive, which asks for confirmation. openWorldHint: the tool reaches a
 * system outside the platform. idempotentHint: a PUT-style tool, the same call has the same effect.
 * `since` (DX-101) is the release that added the tool, from tools-since.ts; "unreleased" is the next one.
 */
export const annotations = (t: Tool) => ({
  readOnlyHint: t.access === "read",
  destructiveHint: t.destructive === true,
  idempotentHint: t.idempotent === true,
  openWorldHint: t.openWorld === true,
  ...(TOOL_SINCE[t.name] ? { since: TOOL_SINCE[t.name] } : {}),
});

// ---------- typed results (DX-76) ----------

/** What a tool without a generated or hand-written schema still promises: an object. */
const OPEN_OUTPUT = { type: "object", additionalProperties: true };
const CONFIRMATION_REPLY = {
  type: "object",
  description: "The call needs the user's confirmation first: nothing was changed",
  properties: {
    confirmationRequired: { const: true },
    tool: { type: "string" },
    change: { type: "string" },
    confirmationToken: { type: "string" },
    expiresInSeconds: { type: "number" },
    next: { type: "string" },
  },
  required: ["confirmationRequired", "confirmationToken"],
};
const APPROVAL_REPLY = {
  type: "object",
  description: "The org requires a second member's approval first: nothing was changed",
  properties: {
    approvalRequired: { const: true },
    approvalId: { type: "string" },
    status: { type: "string" },
    change: { type: "string" },
    next: { type: "string" },
  },
  required: ["approvalRequired"],
};
const DRY_RUN_REPLY = {
  type: "object",
  description: "With dryRun: true, the API's answer for the change it would have made",
};

/**
 * The outputSchema of a tool: its result (the generated schema of its `op`, or its hand-written
 * `output`), and for a tool that can write also the three replies that are not that result: the
 * confirmation question, the approval request and a dry run. The root is an object, as clients
 * require; the alternatives are anyOf because a dry run's answer can also fit the result schema.
 */
export function outputSchemaOf(t: Tool): Record<string, unknown> {
  const result = t.output ?? OUTPUTS[t.name] ?? OPEN_OUTPUT;
  return t.access === "read"
    ? result
    : { type: "object", anyOf: [result, CONFIRMATION_REPLY, APPROVAL_REPLY, DRY_RUN_REPLY] };
}

/** structuredContent of a result: an object as is, an array as {items}, anything else as {value}. */
export const structured = (v: unknown): Record<string, unknown> =>
  Array.isArray(v)
    ? { items: v }
    : v !== null && typeof v === "object"
      ? (v as Record<string, unknown>)
      : v === null || v === undefined
        ? {}
        : { value: v };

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
/** A tool's answer: the JSON as text, and the same value as structuredContent (DX-76). */
const answer = (v: unknown) => ({
  ...text(JSON.stringify(v, null, 2)),
  structuredContent: structured(v),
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

/** What `whoami` answers in group mode (MK-97). */
const GROUP_WHOAMI = {
  type: "object",
  properties: {
    group: { type: "string" },
    scopes: { type: "array", items: { type: "string" } },
    expiresAt: { type: "string" },
  },
  required: ["group", "scopes", "expiresAt"],
};

const INSTRUCTIONS =
  "Bivrotha is a consent-first customer data platform. Start with whoami (and doctor when something does not work). Most tools take orgId; it defaults to BIVROTHA_ORG. Tools that change sharing, consent, destinations or keys return confirmationRequired first: describe the change to the user and only call again with the confirmationToken from the answer after they agree (a bare confirm: true is refused). Never print bvk_ secrets or tokens back to the user unless they asked for them. Results come as text and as structuredContent that matches the tool's outputSchema. Docs: search_docs, the resources bivrotha://docs/<slug> (resources/list), or https://bivrotha.com/llms.txt. Prompts (prompts/list) walk through integrating, debugging a missing event, building an audience, reviewing consent and rotating a key.";

/** The instructions of a connection: the fixed text, and which toolsets it serves and which it can add. */
function instructions(c: Config): string {
  if (c.groupToken)
    return "Bivrotha, connected for one store with a read-only store token. Every tool reads only that store; the store is named by the token, never by an argument. Start with whoami (the store, the scopes the token holds and when it ends). Small counts are shown as bands (under the minimum, a count is hidden), and an answer about too few people is insufficientData. When the token has expired, ask the platform that gave it to you for a new one.";
  const served = servedToolsets(c);
  const more = TOOLSETS.filter((n) => !served.includes(n));
  return `${INSTRUCTIONS} Toolsets served: ${served.join(", ")}.${
    more.length
      ? ` Not served: ${more.join(", ")} (add ?toolsets=a,b to the server URL, or set BIVROTHA_MCP_TOOLSETS; core is always served).`
      : ""
  }`;
}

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

/** What each group token was last said to be, so one connection asks the edge once (until it expires). */
const groupInfos = new Map<string, GroupInfo>();

/**
 * Group mode (MK-97) is exclusive: the configuration loses `token`, `apiKey`, `propertyId` and
 * `orgId`, so a misconfigured server cannot fall back to org-wide tools, and gains the identity of
 * the token (`GET /v1/group-tokens/me`, once). A token the edge does not accept leaves no identity,
 * and nothing is served.
 */
async function inGroupMode(c: Config): Promise<Config> {
  if (!c.groupToken) return c;
  const { token: _t, apiKey: _k, propertyId: _p, orgId: _o, ...rest } = c;
  let info = c.groupInfo ?? groupInfos.get(c.groupToken);
  if (!info || !groupLive({ ...rest, groupInfo: info })) {
    info = undefined;
    groupInfos.delete(c.groupToken);
    try {
      info = (await introspectGroup(c)) ?? undefined;
    } catch {
      // the edge did not answer: no identity, so nothing is served until it does
    }
    if (info) {
      if (groupInfos.size > 1_000) groupInfos.clear(); // shortcut: a process sees few tokens; clear instead of an LRU
      groupInfos.set(c.groupToken, info);
    }
  }
  return { ...rest, groupInfo: info };
}

/** Handles one parsed JSON-RPC message; undefined for notifications. */
export async function handleMessage(req: Req, c0: Config): Promise<Res | undefined> {
  const c = await inGroupMode(c0);
  if (!req || typeof req !== "object" || Array.isArray(req))
    return reply(null, { error: { code: -32600, message: "Invalid Request" } });
  if (req.id === undefined) return undefined; // notification
  const p = (req.params ?? {}) as {
    name?: string;
    arguments?: Args;
    protocolVersion?: string;
    uri?: string;
  };
  switch (req.method) {
    case "initialize": {
      const want = p.protocolVersion ?? "";
      return reply(req.id, {
        result: {
          protocolVersion: PROTOCOL_VERSIONS.includes(want) ? want : PROTOCOL_VERSIONS[0],
          capabilities: { tools: { listChanged: false }, resources: {}, prompts: {} },
          serverInfo: { name: c.name ?? "bivrotha", version: VERSION },
          instructions: instructions(c),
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
            inputSchema: withSpace(t, withDryRun(t, withToken(t))),
            outputSchema: c.groupToken && t.name === "whoami" ? GROUP_WHOAMI : outputSchemaOf(t),
            annotations: annotations(t),
          })),
        },
      });
    case "resources/list":
      try {
        return reply(req.id, { result: { resources: await listDocResources(c) } });
      } catch (e) {
        return reply(req.id, { error: { code: -32603, message: (e as Error).message } });
      }
    case "resources/templates/list":
      return reply(req.id, {
        result: {
          resourceTemplates: [
            {
              uriTemplate: `${DOCS_URI}{slug}`,
              name: "Bivrotha docs page",
              description:
                "A docs page as Markdown, e.g. bivrotha://docs/ai-agents; resources/list names the pages",
              mimeType: "text/markdown",
            },
          ],
        },
      });
    case "resources/read": {
      const uri = typeof p.uri === "string" ? p.uri : "";
      try {
        const page = await readDocResource(c, uri);
        if (page === "invalid")
          return reply(req.id, {
            error: { code: -32602, message: `Unknown resource ${uri}: use ${DOCS_URI}<slug>` },
          });
        if (!page)
          return reply(req.id, { error: { code: -32002, message: `Resource not found: ${uri}` } });
        return reply(req.id, { result: { contents: [page] } });
      } catch (e) {
        return reply(req.id, { error: { code: -32603, message: (e as Error).message } });
      }
    }
    case "prompts/list":
      return reply(req.id, {
        result: {
          prompts: PROMPTS.map((x) => ({
            name: x.name,
            description: x.description,
            arguments: x.arguments,
          })),
        },
      });
    case "prompts/get": {
      const got = getPrompt(p.name ?? "", p.arguments ?? {});
      return reply(
        req.id,
        "error" in got ? { error: { code: -32602, message: got.error } } : { result: got },
      );
    }
    case "tools/call": {
      if (c.groupToken && !groupLive(c)) return reply(req.id, { result: text(EXPIRED, true) });
      const tool = visibleTools(c).find((t) => t.name === p.name);
      if (!tool) {
        // in group mode a tool that is not a store tool is simply unknown: nothing says it exists
        const hidden = !c.groupToken && TOOLS.some((t) => t.name === p.name);
        return reply(req.id, {
          error: {
            code: -32602,
            message: hidden
              ? `Tool ${p.name} is not available in this mode (read-only, allowlist, toolsets or missing edge key)`
              : `Unknown tool ${p.name}`,
          },
        });
      }
      const args = p.arguments ?? {};
      let cc: Config;
      try {
        cc = spaceOf(tool, args, c);
      } catch (e) {
        return reply(req.id, { result: failure(e) });
      }
      if (isDryRun(tool, args)) {
        try {
          const refusal = await dryRunRefusal(c);
          if (refusal) return reply(req.id, { result: text(refusal, true) });
          // Not through runWithApproval: a dry run must not file an approval request.
          const out = await tool.run(boundArgs(args), { ...cc, dryRun: true });
          return reply(req.id, {
            result: {
              content: [
                { type: "text", text: JSON.stringify(out, null, 2) },
                { type: "text", text: "To apply: call again without dryRun" },
              ],
              structuredContent: structured(out),
            },
          });
        } catch (e) {
          return reply(req.id, { result: failure(e) });
        }
      }
      let runArgs = args;
      if (isSensitive(tool, args)) {
        const token = typeof args.confirmationToken === "string" ? args.confirmationToken : "";
        // A call that cannot run is refused before the user is asked about it (`confirm` is the gate itself).
        const missing = ((tool.inputSchema as { required?: string[] }).required ?? []).filter(
          (k) => k !== "confirm" && args[k] === undefined,
        );
        if (!token && missing.length)
          return reply(req.id, {
            result: failure(new Error(`Missing required argument: ${missing.join(", ")}`)),
          });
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
            result: answer({
              confirmationRequired: true,
              tool: tool.name,
              change: tool.preview?.(args) ?? `Run ${tool.name}.`,
              confirmationToken: await issueToken(c, tool.name, args),
              expiresInSeconds: CONFIRMATION_TTL_S,
              next: "Describe this change to the user. Only if they agree, call the tool again with the same arguments plus this confirmationToken. It works once, for these arguments only.",
            }),
          });
        runArgs = {
          ...boundArgs(args),
          ...(typeof args.confirm === "string" ? {} : { confirm: true }),
        };
      } else if ("confirmationToken" in args) runArgs = boundArgs(args);
      try {
        const out = await runWithApproval(tool, runArgs, cc);
        return reply(req.id, { result: answer(out) });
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
