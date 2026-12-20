import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-54). */
export const tool: Tool = {
  name: "get_conversions",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/conversions",
  description:
    "The events that count as a conversion for a property (GET /analytics/conversions), in order, each with an optional value field; one is primary. builtIn true means the property has no list of its own and purchase, order_completed, checkout_completed and conversion count. Attribution, time-to-convert, the content report, experiments, journeys, lookalike outcomes and the benchmark read this list.",
  inputSchema: obj({ orgId: S.org, propertyId: S.uuid }, ["propertyId"]),
  run: (a, c) =>
    mgmt(
      c,
      `/analytics/conversions?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`,
    ),
};
