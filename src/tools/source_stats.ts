import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "source_stats",
  access: "read",
  toolset: "events",
  op: "GET /sources/{id}/stats",
  description:
    "Volume and outcomes of one source over the last days: accepted, quarantined, rejected, duplicate, anonymous (consent-dropped, with reasons), sampled, overBudget, held, test; a 5-minute, hourly or daily series; lastSeenAt / lastEventAt; the SDK versions seen. groupBy eventName, reason or sdkVersion adds the top groups by volume. bucket 5m covers at most 48 hours and hour at most 30 days; since and until (ISO times) replace days.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      days: { type: "integer", minimum: 1, maximum: 90 },
      grain: { type: "string", enum: ["hour", "day"] },
      bucket: {
        type: "string",
        enum: ["5m", "hour", "day"],
        description: "Series width; wins over grain",
      },
      since: { type: "string", format: "date-time" },
      until: { type: "string", format: "date-time", description: "Needs since" },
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
        bucket: opt(a, "bucket"),
        since: opt(a, "since"),
        until: opt(a, "until"),
        groupBy: opt(a, "groupBy"),
      })}`,
    ),
};
