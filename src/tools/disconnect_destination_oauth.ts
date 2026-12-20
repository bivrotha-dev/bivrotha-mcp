import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: its events are held until it is connected again). */
export const tool: Tool = {
  name: "disconnect_destination_oauth",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /destinations/{id}/oauth",
  preview: (a) =>
    `Disconnect the vendor account of destination ${String(a.id)}: its tokens are removed and its events are held.`,
  description:
    "Disconnect a destination's vendor account (DELETE /destinations/{id}/oauth): the refresh token is " +
    "revoked at the vendor where it has a revoke endpoint and the destination's tokens are removed; a " +
    "client_id and client_secret it holds stay. Its events are held (health needs_reauth) until it is " +
    "connected again with start_destination_oauth. Returns {disconnected, revoked}. " +
    "Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: { type: "string", description: "Destination id" } }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/destinations/${enc(str(a, "id"))}/oauth?${orgQuery(orgOf(a, c))}`, {
      method: "DELETE",
    }),
};
