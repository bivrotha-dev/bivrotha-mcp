import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "source_stats",
  access: "read",
  toolset: "events",
  op: "GET /sources/{id}/stats",
  description:
    "Volume and outcomes of one source over the last days: accepted, quarantined, rejected, duplicate, anonymous (consent-dropped, with reasons), sampled, overBudget, held, test; an hourly or daily series; lastSeenAt; the SDK versions seen. groupBy eventName, reason or sdkVersion adds the top groups by volume. grain hour is limited to 7 days.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      days: { type: "integer", minimum: 1, maximum: 90 },
      grain: { type: "string", enum: ["hour", "day"] },
      groupBy: { type: "string", enum: ["eventName", "reason", "sdkVersion"] },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/sources/${enc(str(a, "id"))}/stats?${orgQuery(orgOf(a, c), {
        days: a.days === undefined ? undefined : String(a.days),
        grain: opt(a, "grain"),
        groupBy: opt(a, "groupBy"),
      })}`,
    ),
};
