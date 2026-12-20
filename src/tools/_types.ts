/** The types tool files and server.ts share. Files in this directory that start with "_" are not tools. */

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
  /**
   * The environment data space management calls read and write (OP-12): `staging` or `dev`, sent as
   * `?environment=`; unset or `prod` = production. Default BIVROTHA_ENV_SPACE; a tool call's own
   * `environment` argument wins for that call.
   */
  environment?: "prod" | "staging" | "dev" | undefined;
  /** Only read tools are listed and callable (BIVROTHA_MCP_READ_ONLY=1, or a read-only token). */
  readOnly?: boolean | undefined;
  /** Allowlist of tool names (BIVROTHA_MCP_TOOLS=a,b,c); unset = all. */
  tools?: string[] | undefined;
  /** Toolsets to serve (BIVROTHA_MCP_TOOLSETS=debug,config, or ?toolsets= on the hosted URL); unset or empty = all. `core` is always served. */
  toolsets?: string[] | undefined;
  /**
   * Group mode (MK-97): a group token (`g1.`, BIVROTHA_GROUP_TOKEN or the hosted bearer). The server
   * is then exclusive: `token`, `apiKey`, `propertyId` and `orgId` are ignored and never sent, only
   * tools marked `group` are served, and every call carries this token to the edge and nothing else.
   */
  groupToken?: string | undefined;
  /** What `GET /v1/group-tokens/me` said about `groupToken`; read once per token, never from a tool argument. */
  groupInfo?: GroupInfo | undefined;
  /** Server name reported on initialize. */
  name?: string | undefined;
  /**
   * Set by the server for one tool call that came with `dryRun: true` (DX-74): every non-GET request
   * of the call asks for a dry run, and the call fails unless the answer says it was one.
   */
  dryRun?: boolean | undefined;
  fetch?: typeof fetch;
  /** Injected for tests (doctor polls). */
  sleep?: (ms: number) => Promise<void>;
  /**
   * Single-use confirmation tokens (DX-73). Unset = one in-process store, right for the stdio server
   * (one process); the hosted endpoint injects a Postgres store so any app instance can redeem.
   */
  confirmations?: ConfirmationStore | undefined;
  /**
   * Asks the user through the client (MCP elicitation) when the client supports it. Resolves with the
   * user's answer; rejects on timeout or transport failure, and the caller then falls back to a
   * confirmation token. Set per connection by the transport (bin.ts, app /mcp).
   */
  elicit?: ((req: ElicitRequest) => Promise<ElicitResult>) | undefined;
}

/** The identity of a group token: its group, the scopes it holds and when it ends (ISO instant). */
export interface GroupInfo {
  group: string;
  scopes: string[];
  expiresAt: string;
}

/** What a confirmation token is bound to. `hash` is sha256 of the token; the token itself is never stored. */
export interface ConfirmationRecord {
  hash: string;
  tool: string;
  /** sha256 of the canonical JSON of the arguments without confirm and confirmationToken. */
  argsHash: string;
  /** Expiry, epoch milliseconds. */
  exp: number;
}

export interface ConfirmationStore {
  issue(rec: ConfirmationRecord): Promise<void>;
  /** Removes and returns the record (single use), or null when unknown. Expiry is checked by the caller. */
  redeem(hash: string): Promise<ConfirmationRecord | null>;
}

/** The request of an elicitation: `message` and `requestedSchema` go to the client, the rest is for the transport. */
export interface ElicitRequest {
  message: string;
  requestedSchema: Record<string, unknown>;
  tool: string;
  argsHash: string;
}
export interface ElicitResult {
  action: "accept" | "decline" | "cancel";
  content?: { approve?: boolean } | undefined;
}

/** read: no side effects. write: changes data. sensitive: changes sharing, consent, destinations or keys; needs confirm. */
export type Access = "read" | "write" | "sensitive";
export type Args = Record<string, unknown>;

/** The groups tools are served in (DX-75). `core` is always served; the others can be picked with toolsets. */
export const TOOLSETS = [
  "core",
  "people",
  "events",
  "debug",
  "config",
  "analytics",
  "audiences",
  "catalog",
  "keys",
  "billing",
] as const;
export type Toolset = (typeof TOOLSETS)[number];

export interface Tool {
  name: string;
  description: string;
  access: Access;
  /** The group the tool is served in; a tool with none is `core`. */
  toolset?: Toolset;
  /**
   * The OpenAPI operation the result comes from, e.g. "GET /profiles/lookup" (management paths) or
   * "POST /v1/events" (edge); its 2xx response is the tool's outputSchema (DX-76, outputs.generated.ts).
   */
  op?: string;
  /** Hand-written result schema, for a tool that composes calls or reshapes the answer (no `op`). */
  output?: Record<string, unknown>;
  /** The tool deletes or overwrites data that cannot be restored from the answer (destructiveHint). */
  destructive?: boolean;
  /** The tool reaches a system outside the platform (a webhook endpoint, a destination, a payment): openWorldHint. */
  openWorld?: boolean;
  /** Repeating the call with the same arguments has the same effect (PUT-style tools): idempotentHint. */
  idempotent?: boolean;
  /** Needs the edge credentials (bvk_ secret + property id); hidden when they are not configured. */
  edge?: boolean;
  /**
   * Served in group mode (MK-97): the tool only calls routes a group token may call. Without it a
   * tool is not listed and not callable there ("unknown tool").
   */
  group?: true;
  /** Served only in group mode: a store tool whose group comes from the token, so it has no meaning without one. */
  groupOnly?: true;
  /** The group token scope the tool needs (e.g. group:analytics); in group mode it is listed only when the token holds it. */
  groupScope?: string;
  /** For write tools that are only sometimes sensitive (e.g. sharing mode other than private). */
  sensitiveWhen?: (a: Args) => boolean;
  /** Human summary of what a sensitive call would do, shown when confirmation is needed. */
  preview?: (a: Args) => string;
  inputSchema: Record<string, unknown>;
  run(a: Args, c: Config): Promise<unknown>;
}
