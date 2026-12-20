import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "check_sensitivity",
  access: "read",
  toolset: "events",
  op: "POST /events/sensitivity-check",
  description:
    "The verdict ingest would give events, catalog items and free-text strings, and nothing is stored (POST /events/sensitivity-check, at most 1000 entries in total): clean, redact, sensitive_item (a sensitive word only in a title, name, category or description of an item, which the property keeps because sensitiveItems is keep, and which builds no interest and stays inside the org) or quarantine, with every finding, and a summary by category and term. propertyId applies that property's sensitiveItems and sensitiveAllow. Under keep, brand is never scanned. Use it before importing a catalog or changing sensitiveItems.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    locale: { type: "string", description: "For example de-AT: selects the terms by language" },
    events: {
      type: "array",
      maxItems: 1000,
      items: obj({ eventName: S.str, attributes: { type: "object" } }, ["attributes"]),
    },
    items: {
      type: "array",
      maxItems: 1000,
      items: obj({
        id: S.str,
        title: S.str,
        name: S.str,
        category: S.str,
        brand: S.str,
        description: S.str,
      }),
    },
    texts: { type: "array", maxItems: 1000, items: { type: "string" } },
  }),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/events/sensitivity-check?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
