import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: units that are not currencies (EV-54). */
export const tool: Tool = {
  name: "list_units",
  access: "read",
  toolset: "analytics",
  op: "GET /events/units",
  description:
    "The org's registered units: values that are not ISO 4217 money (points, credits, tokens, " +
    "stablecoins). Each is {code, decimals, kind, label}. A `units` schema field {amount, unit} is " +
    "rounded half to even to its unit's decimals and listed by revenue_report under `units`, " +
    "never converted to a currency.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/events/units?${orgQuery(orgOf(a, c), {})}`),
};
