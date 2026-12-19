import { list, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events (EV-62). */
export const tool: Tool = {
  name: "schema_violations",
  access: "read",
  toolset: "events",
  op: "GET /schemas/violations",
  description:
    "Who sends bad events: the edge's hourly counts of schema issues (warned, quarantined, rejected) " +
    "grouped by event, field path, rule, source and SDK version, busiest first. Each row carries up " +
    "to three sample event ids to open with event_fate. These counts come from the edge; the Data " +
    "health violation rate is the engine's.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    groupBy: {
      type: "array",
      items: { type: "string", enum: ["event", "path", "rule", "source", "sdkVersion"] },
      description: "Columns to group by (default event, path, rule).",
    },
    from: { type: "string", format: "date-time", description: "Default: 24 hours before `to`." },
    to: {
      type: "string",
      format: "date-time",
      description: "Default: now. At most 30 days after from.",
    },
    event: S.str,
    rule: S.str,
    source: S.str,
    outcome: { type: "string", enum: ["warned", "quarantined", "rejected"] },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/violations?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId") ?? c.propertyId,
        groupBy: list(a, "groupBy"),
        from: opt(a, "from"),
        to: opt(a, "to"),
        event: opt(a, "event"),
        rule: opt(a, "rule"),
        source: opt(a, "source"),
        outcome: opt(a, "outcome"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      })}`,
    ),
};
