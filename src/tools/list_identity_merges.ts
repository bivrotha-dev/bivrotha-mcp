import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "list_identity_merges",
  access: "read",
  toolset: "people",
  op: "GET /identity/merges",
  description:
    "Merges of the org's identity graph, newest first (GET /identity/merges, EV-79, EV-84): mergeId, when, method, source, rule, the kept profile (into), the retired one (from), the ids moved (only your own), events moved and whether it was reversed. Filter by from and to (RFC 3339 or a date; since is the older name of from), method (property_id, account_id, contact_token, tenant_contact, network_handoff, external_id, manual), source (a property id, alias, api or network), propertyId and reverted (false = active, true = reversed, all). limit is 100 by default, at most 1000; pass nextCursor as cursor for the next page. This is the history to reconcile a table keyed by profile id with, past the seven days of the change feed.",
  inputSchema: obj({
    orgId: S.org,
    from: {
      type: "string",
      description: "Merges linked at or after this time (RFC 3339 or a date)",
    },
    to: {
      type: "string",
      description: "Merges linked at or before this time (RFC 3339 or a date)",
    },
    since: { type: "string", description: "The older name of from" },
    method: {
      type: "string",
      enum: [
        "property_id",
        "account_id",
        "contact_token",
        "tenant_contact",
        "network_handoff",
        "external_id",
        "manual",
      ],
    },
    source: { type: "string", description: "A property id, alias, api or network" },
    propertyId: S.property,
    reverted: { type: "string", enum: ["false", "true", "all"], description: "Default false" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: { type: "string", description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/merges?${orgQuery(orgOf(a, c), {
        from: opt(a, "from"),
        to: opt(a, "to"),
        since: opt(a, "since"),
        method: opt(a, "method"),
        source: opt(a, "source"),
        propertyId: opt(a, "propertyId"),
        reverted: opt(a, "reverted"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: a.cursor === undefined ? undefined : String(a.cursor),
      })}`,
    ),
};
