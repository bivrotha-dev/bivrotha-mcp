import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "set_profile_change_settings",
  access: "write",
  toolset: "people",
  idempotent: true,
  op: "PUT /profiles/change-settings",
  description:
    "Set the thresholds of the profile change feed (PUT /profiles/change-settings); only the fields given change.",
  inputSchema: obj(
    {
      orgId: S.org,
      interestThreshold: { type: "number", minimum: 0, maximum: 1 },
      scoreDelta: { type: "number", minimum: 0, maximum: 1 },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/change-settings?${orgQuery(orgOf(a, c))}`,
      put(
        Object.fromEntries(
          ["interestThreshold", "scoreDelta"]
            .filter((k) => a[k] !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    ),
};
