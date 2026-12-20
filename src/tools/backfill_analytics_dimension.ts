import { json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-92). */
export const tool: Tool = {
  name: "backfill_analytics_dimension",
  access: "write",
  toolset: "analytics",
  op: "POST /analytics/dimensions/backfill",
  preview: (a) =>
    `backfill ${String(a.path)} on ${String(a.event ?? "*")} for older events: only values the stored rows still hold are recovered`,
  description:
    "Start the backfill of one declared dimension (POST /analytics/dimensions/backfill; schemas.manage): the engine moves, in batches, the value an older event still has on its row into its stored attributes. Raw attributes are not stored, so events with no value left are counted as missing, not recovered; read recovered and missing in get_analytics_dimensions. from and to (RFC 3339) limit it to events in that range. 404 when the dimension is not declared, 409 when one is already running.",
  inputSchema: obj(
    {
      orgId: S.org,
      event: { type: "string", default: "*", description: "An event name, or * for every event" },
      path: { type: "string", description: "A declared path, e.g. item.category" },
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
    },
    ["path"],
  ),
  run: (a, c) =>
    mgmt(c, `/analytics/dimensions/backfill?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json({
        event: opt(a, "event") ?? "*",
        path: str(a, "path"),
        ...(opt(a, "from") ? { from: opt(a, "from") } : {}),
        ...(opt(a, "to") ? { to: opt(a, "to") } : {}),
      }),
    }),
};
