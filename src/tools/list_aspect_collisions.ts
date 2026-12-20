import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspect_collisions",
  access: "read",
  toolset: "events",
  op: "GET /aspects/collisions",
  description:
    "Fields this org sends that share a name with an aspect key or an aspect domain (GET /aspects/collisions): " +
    "the aspects its children map to, whether the org's own event schema declares it (shielded: never read as an " +
    "aspect) and the unregistered-field findings of the last 30 days. Fix a clash by declaring the field in the " +
    "schema or with set_aspect_domain.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/aspects/collisions?${orgQuery(orgOf(a, c), {})}`),
};
