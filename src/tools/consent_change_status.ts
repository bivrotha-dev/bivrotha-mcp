import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent (docs/consent/revoke.md, "Following a change to completion"). */
export const tool: Tool = {
  name: "consent_change_status",
  access: "read",
  toolset: "people",
  op: "GET /consent/changes/{changeId}",
  description:
    "Where a revoke, an erase or a consent write stands, by the changeId its 202 answer returned: each effect (collection_stopped, audiences_exited, destinations_stopped, destination_removed per destination, derived data, raw events) is pending, done, failed or not_applicable, and `status` is pending, completed or failed. An unknown id is a 404 unknown_change.",
  inputSchema: obj({ orgId: S.org, changeId: { ...S.str, maxLength: 200 } }, ["changeId"]),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/changes/${encodeURIComponent(str(a, "changeId"))}?${orgQuery(orgOf(a, c), {})}`,
    ),
};
