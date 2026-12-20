import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "flag_stats",
  access: "read",
  toolset: "analytics",
  op: "GET /flags/{key}/stats",
  description:
    "How often each variant of a flag was served and exposed (GET /flags/{key}/stats): per variant evaluations, exposures, lastEvaluatedAt and lastExposedAt over the last days (default 30). Evaluations are counted by the SDKs and reported at most once a minute, so a flag nobody evaluates shows none; this is what marks a flag stale (list_flags with stale: true).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      key: S.str,
      days: { type: "integer", minimum: 1, maximum: 365 },
    },
    ["propertyId", "key"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/flags/${enc(str(a, "key"))}/stats?${orgQuery(orgOf(a, c), {
        propertyId: str(a, "propertyId"),
        days: a.days === undefined ? undefined : String(a.days),
      })}`,
    ),
};
