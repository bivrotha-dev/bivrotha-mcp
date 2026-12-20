import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: units that are not currencies (EV-54). */
export const tool: Tool = {
  name: "set_unit",
  access: "write",
  toolset: "analytics",
  op: "PUT /events/units",
  description:
    "Register a unit that is not an ISO 4217 currency, or change its kind or label. Amounts of the " +
    "unit are rounded half to even to `decimals` (0 to 18). An ISO 4217 code is refused (409 " +
    "unit_is_currency); the decimals of a unit that events carry cannot change (409 unit_in_use); " +
    "an org has at most 50 units (409 too_many_units).",
  inputSchema: obj(
    {
      orgId: S.org,
      code: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9_]{1,11}$" },
      decimals: { type: "integer", minimum: 0, maximum: 18 },
      kind: { type: "string", enum: ["crypto", "points", "credits", "other"] },
      label: { type: "string", maxLength: 80 },
    },
    ["code", "decimals", "kind"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/events/units?${orgQuery(orgOf(a, c), {})}`, { method: "PUT", ...json(body) });
  },
};
