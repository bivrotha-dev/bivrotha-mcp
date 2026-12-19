import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: the test lane (DX-93). */
export const tool: Tool = {
  name: "clear_test_data",
  access: "write",
  toolset: "events",
  op: "DELETE /properties/{id}/test-data",
  destructive: true,
  description:
    "Delete the test lane of one property: the profiles, events, audience memberships and journey " +
    "instances that test-mode events created (events sent with ?test=1, a test key or the sandbox " +
    "host run through the real pipeline under the reserved ids bvtest:<propertyId>:<id>). Live " +
    "data is never touched; the lane also empties itself after 7 days. Returns how many profiles, " +
    "events and memberships were removed.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) => {
    const id = encodeURIComponent(String(a.propertyId));
    return mgmt(c, `/properties/${id}/test-data?${orgQuery(orgOf(a, c))}`, { method: "DELETE" });
  },
};
