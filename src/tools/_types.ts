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
export type Args = Record<string, unknown>;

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
