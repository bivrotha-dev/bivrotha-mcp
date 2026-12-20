import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: config (OP-103). */
export const tool: Tool = {
  name: "list_sender_domains",
  access: "read",
  toolset: "config",
  op: "GET /sender-domains",
  description:
    "The domains the org's privacy mail and invitations are sent from (GET /sender-domains), each " +
    "with its status (pending, verified, failed) and the DNS records to publish. It changes nothing. " +
    "Needs data.read.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/sender-domains?${orgQuery(orgOf(a, c))}`),
};
