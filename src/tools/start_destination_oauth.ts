import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: it authorises access to an account at a vendor). */
export const tool: Tool = {
  name: "start_destination_oauth",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/oauth/start",
  preview: (a) =>
    `Start connecting the vendor account of destination ${String(a.id)}: a consent link is returned for the user to open.`,
  description:
    "Start the hosted OAuth connect flow of a destination (POST /destinations/{id}/oauth/start). " +
    "Returns {authorizeUrl, state, expiresAt}: give authorizeUrl to the user to open in a browser " +
    "(valid 10 minutes, single use); after they consent the destination holds a refresh token, " +
    "its access token is renewed automatically and a destination held as needs_reauth resumes. " +
    "Only for catalog entries whose oauth.connect is true; 409 oauth_client_missing when neither the " +
    "destination (client_id, client_secret) nor the operator has a client for the entry. " +
    "Poll get_destination until oauth.connected is true. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", description: "Destination id" },
      redirectAfter: {
        type: "string",
        description: "Dashboard path to open once connected (default: the destination's page)",
      },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/destinations/${enc(str(a, "id"))}/oauth/start?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify(
        typeof a.redirectAfter === "string" ? { redirectAfter: a.redirectAfter } : {},
      ),
    }),
};
