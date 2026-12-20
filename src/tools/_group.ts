import { VERSION } from "../version.ts";
import { call, edge, HttpError } from "./_lib.ts";
import type { Config, GroupInfo } from "./_types.ts";

/**
 * MK-7, MK-8, MK-97: a group read goes to the edge with the group-bound token of the connection
 * (`Config.groupToken`: BIVROTHA_GROUP_TOKEN, or the `g1.` bearer of the hosted endpoint) when there
 * is one, and otherwise with the server credentials. The token reaches only its own group, so an
 * agent holding it cannot read another seller's data; in group mode nothing else is sent, apart from
 * `X-Bivrotha-Client`, which makes the edge's audit row say the call came through MCP.
 */
export async function groupEdge(c: Config, path: string, init: RequestInit = {}): Promise<unknown> {
  const token = c.groupToken;
  if (!token) return edge(c, path, init);
  if (!token.startsWith("g1.")) throw new Error("the group token must start with g1.");
  try {
    return await call(c, `${c.edgeUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        "x-bivrotha-client": `mcp/${VERSION}`,
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
    });
  } catch (e) {
    throw groupFailure(e);
  }
}

export const EXPIRED = "the store token expired; ask the platform for a new one";
const REFUSED = "this token cannot do that";

/** An edge refusal of a group call as one line an agent can act on; anything else is passed on. */
export function groupFailure(e: unknown): unknown {
  if (!(e instanceof HttpError)) return e;
  if (e.status === 401) return new Error(EXPIRED);
  if (e.status === 403 && /group_token_route|group_mismatch|insufficient_scope/.test(e.body))
    return new Error(REFUSED);
  return e;
}

/**
 * What the token is (`GET /v1/group-tokens/me`): null when the edge does not accept it (expired,
 * revoked, switched off); any other failure is thrown. Sends the token and nothing else.
 */
export async function introspectGroup(c: Config): Promise<GroupInfo | null> {
  if (!c.groupToken?.startsWith("g1.")) return null;
  try {
    const me = (await groupEdge(c, "/v1/group-tokens/me")) as Partial<GroupInfo> | null;
    return me &&
      typeof me.group === "string" &&
      Array.isArray(me.scopes) &&
      typeof me.expiresAt === "string"
      ? { group: me.group, scopes: me.scopes.map(String), expiresAt: me.expiresAt }
      : null;
  } catch (e) {
    if (e instanceof Error && e.message === EXPIRED) return null;
    throw e;
  }
}

/** The group of the connection: the one the token names, never an argument of the call. */
export const storeOf = (c: Config): string => {
  const g = c.groupInfo?.group;
  if (!g) throw new Error(EXPIRED);
  return g;
};

export const groupPath = (group: string, rest = "") =>
  `/v1/groups/${encodeURIComponent(group)}${rest}`;
/** A path under the connection's own group. */
export const storePath = (c: Config, rest = "") => groupPath(storeOf(c), rest);

/**
 * The query string of a group analytics call from a tool's arguments: each of `keys` that is set
 * (a list is comma-separated), and `filters` as repeated `filter=` parameters. The group and the
 * property are never taken from here; the edge fixes them from the token.
 */
export function storeQuery(a: Record<string, unknown>, keys: string[]): string {
  const q = new URLSearchParams();
  for (const k of keys) {
    const v = a[k];
    if (Array.isArray(v)) q.set(k, v.map(String).join(","));
    else if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  if (Array.isArray(a.filters)) for (const f of a.filters) q.append("filter", String(f));
  return q.size ? `?${q}` : "";
}
