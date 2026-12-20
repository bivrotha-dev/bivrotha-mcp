import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-86). */
export const tool: Tool = {
  name: "preview_computed_trait",
  access: "read",
  toolset: "people",
  op: "POST /computed-traits/preview",
  description:
    "Try a computed trait definition on stored events before put_computed_trait; nothing is saved. Give the whole definition (the same body as put_computed_trait) and up to 10 `subjects` (any profile identifier). The answer has, per subject, the value, `matched` (events counted), `rejected` (events of the right name that `where` or an unreadable amount left out) and `unavailable` (events that kept no attributes to judge by), the newest counted events (with data.export only), and for a sample of people (`sample`, default 200, at most 500) a `distribution`. `warnings` explain a silent zero: where_path_never_seen (a misspelled `where` path), property_never_seen, property_not_numeric, event_never_seen, attributes_unavailable.",
  inputSchema: obj(
    {
      orgId: S.org,
      definition: { type: "object", description: "The trait, as put_computed_trait takes it" },
      subjects: {
        type: "array",
        items: { type: "string" },
        maxItems: 10,
        description: "People to read the value for (profile identifiers)",
      },
      sample: { type: "integer", minimum: 0, maximum: 500 },
    },
    ["definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/computed-traits/preview?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
