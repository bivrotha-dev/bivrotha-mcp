import { call, edge } from "./_lib.ts";
import type { Config } from "./_types.ts";

/**
 * MK-7, MK-8: a group read goes to the edge with a group-bound token (`BIVROTHA_GROUP_TOKEN`, the
 * `g1...` value a server minted) when one is set, and otherwise with the server credentials. The
 * token reaches only its own group, so an agent holding it cannot read another seller's data.
 */
export const groupEdge = (c: Config, path: string, init: RequestInit = {}) => {
  const token = process.env.BIVROTHA_GROUP_TOKEN;
  if (!token) return edge(c, path, init);
  if (!token.startsWith("g1.")) throw new Error("BIVROTHA_GROUP_TOKEN must be a g1. group token");
  return call(c, `${c.edgeUrl}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
  });
};

export const groupPath = (group: string, rest = "") =>
  `/v1/groups/${encodeURIComponent(group)}${rest}`;
