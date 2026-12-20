import { mgmt, obj, orgOf, orgQuery, put, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "set_interest_alias",
  access: "write",
  toolset: "people",
  op: "PUT /interests/aliases",
  idempotent: true,
  preview: (a) =>
    `fold ${JSON.stringify(a.from)} onto "${String(a.to)}" for ${String(a.kind)} interests`,
  description:
    "Fold spellings of an interest value onto one canonical value (PUT /interests/aliases): " +
    "every `from` (1 to 200) becomes an alias of `to` for the kind (brand, category, size or an " +
    "item attribute name). Values are normalised first (lower-case, punctuation dropped, spaces " +
    "collapsed); aliases never chain; 422 alias_cycle when a value would point at itself. New " +
    "events use it at once; profiles stored earlier follow with POST /interests/aliases/apply. " +
    "Test spellings first with normalize_interest_values.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: S.str,
      from: { ...strs, minItems: 1, maxItems: 200 },
      to: S.str,
    },
    ["kind", "from", "to"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/interests/aliases?${orgQuery(orgOf(a, c))}`,
      put({ kind: a.kind, from: a.from, to: a.to }),
    ),
};
