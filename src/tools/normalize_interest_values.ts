import { mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "normalize_interest_values",
  access: "read",
  toolset: "people",
  op: "POST /interests/normalize",
  description:
    "Test spellings before sending them (POST /interests/normalize; nothing is stored). For each " +
    "value of a kind (brand, category, size or an item attribute name) it answers what it " +
    "normalises to, its canonical value under the org's aliases and the interest nodes " +
    "(private/<kind>/<value>) an event carrying it would build. A category path such as " +
    '"Shoes > Running" builds one node per prefix.',
  inputSchema: obj({ orgId: S.org, kind: S.str, values: { ...strs, minItems: 1, maxItems: 100 } }, [
    "kind",
    "values",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/interests/normalize?${orgQuery(orgOf(a, c))}`,
      post({ kind: a.kind, values: a.values }),
    ),
};
