import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics. */
export const tool: Tool = {
  name: "query_analytics",
  access: "read",
  toolset: "analytics",
  output: OUT.query_analytics,
  description:
    "Analytics: kind=series (event count over time; event, grain hour|day, default day), funnel (2-5 steps, windowSeconds), usage (events per day by outcome; days), attribution (conversions credited to touches: UTM, click-id, referrer and declared touch types such as a partner or a code; model, windowDays, days or from/to, touch, conversion, groupBy touch_id for one row per partner or code; 422 not_a_conversion_event when conversion is not in the property's list), breakdown (event split by one dimension `by`: country, source, utm_source, segment, attr.<key>, trait.<key>, flag.<key>: the variant the person was exposed to before the event, at most 3 different flag dimensions per query...) or query (the POST /analytics/query body in `query`; its own kind is events (groupBy, filters, measure), funnel, retention, paths, time_to_convert or ltv, with per-step where filters; see docs/analytics.md). propertyId (one id or a comma-separated list), groupId (only events that name that group; `by` and groupBy accept `group` too) and audienceId narrow every kind; `by` also splits a series or funnel into groups. from/to are RFC 3339 times. Answers { rows, meta, nextCursor? }: meta says how fresh the data is (asOf, rolledUpTo, partial) and whether a limit cut the rows (rowsTruncated). When more rows exist, nextCursor is set: send it back as `cursor` with the same arguments for the next page (breakdown, and query of kind events; up to 100,000 rows deep). tz (an IANA zone; default the org's analytics zone) cuts days and weeks and makes a date-only from/to that zone's midnight; countBy person|subject says what a people figure counts (default person: one per profile); traitAt and segmentAt (event|latest) read trait and segment dimensions as they were at each event; attribution takes currency (an ISO 4217 code) and otherwise answers one block per currency. Query measures also include min, max, median, p99, distinct, p90, per_person and {ratio:[a,b]}, with compareTo and cumulative. kind=events lists the event names with count, firstSeen, lastSeen and a 7-day trend (from, to, propertyId, limit); kind=attributes (with event) lists the attributes that event carries: type, fillRate, distinctApprox, topValues (only values 5 or more sampled events carry), sensitive and declared, for building attr.<key> breakdowns and filters. includeAnonymous adds the events the edge counted without a profile; weighted=false returns raw counts of sampled events. Larger results are asynchronous (`bivrotha query json --async` or POST /analytics/query?async=1) and are not run by this tool.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: { enum: ["series", "funnel", "usage", "breakdown", "attribution", "query", "events", "attributes"] },
      by: S.str,
      query: {
        type: "object",
        description:
          "POST /analytics/query body: kind (default events) plus that kind's fields, filters, by, audienceId, propertyId",
      },
      cursor: {
        type: "string",
        description:
          "nextCursor of the previous page (breakdown or query of kind events); the other arguments must be the same",
      },
      event: S.str,
      steps: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      grain: { enum: ["hour", "day", "h", "d", "hourly", "daily"], default: "day" },
      windowSeconds: { type: "integer", minimum: 1 },
      model: { enum: ["first", "last", "linear", "position_based"], description: "attribution: the credit model (default last)" },
      windowDays: { type: "integer", minimum: 1, maximum: 90, description: "attribution: lookback for touches (default 30)" },
      touch: {
        type: "string",
        description: "attribution: comma-separated touch types to credit (marketing and declared types)",
      },
      conversion: {
        type: "string",
        description: "attribution: only conversions of this event of the property's conversion list",
      },
      groupBy: {
        enum: ["channel", "touch_type", "touch_id", "campaign"],
        description: "attribution: how rows group (default channel)",
      },
      days: { type: "integer", minimum: 1, maximum: 366 },
      propertyId: {
        type: "string",
        description: "One property id, or a comma-separated list of up to 20 (usage takes one)",
      },
      audienceId: { type: "string", format: "uuid" },
      groupId: {
        type: "string",
        description: "Only events that name this group (the event's groupId)",
      },
      tz: { type: "string", description: "IANA time zone of days, weeks and the range, e.g. America/New_York" },
      countBy: { enum: ["person", "subject"], description: "What people figures count (default person)" },
      traitAt: { enum: ["event", "latest"], description: "trait dimensions as at each event, or now (default latest)" },
      segmentAt: { enum: ["event", "latest"], description: "segment dimensions as at each event, or now (default latest)" },
      currency: { type: "string", description: "attribution: only this ISO 4217 currency" },
      includeAnonymous: {
        type: "boolean",
        description:
          "series (day), breakdown (by country or event) and query of kind events: add the events accepted without a profile, counted per UTC day and never stored; rows gain `anonymous`. Only a count, in UTC",
      },
      weighted: {
        type: "boolean",
        description: "false returns the raw counts of the kept events instead of counts weighted by the sample rate",
      },
      limit: { type: "integer", minimum: 1, maximum: 1000, description: "events: most event names" },
      top: { type: "integer", minimum: 1, maximum: 25, description: "attributes: top values per attribute" },
      source: {
        enum: ["any", "live", "backfill"],
        description:
          "Whether imported history counts: live leaves it out, backfill keeps only it, any (default) counts both",
      },
    },
    ["kind"],
  ),
  run: (a, c) => {
    const org = orgOf(a, c);
    const kind = str(a, "kind");
    const propertyId = opt(a, "propertyId");
    if (kind === "usage")
      return mgmt(
        c,
        `/usage?${orgQuery(org, {
          days: a.days === undefined ? undefined : String(a.days),
          propertyId,
        })}`,
      );
    const range = { from: opt(a, "from"), to: opt(a, "to") };
    if (kind === "events")
      return mgmt(
        c,
        `/analytics/events?${orgQuery(org, { ...range, propertyId, limit: a.limit === undefined ? undefined : String(a.limit), envelope: "1" })}`,
      );
    if (kind === "attributes")
      return mgmt(
        c,
        `/analytics/events/${encodeURIComponent(str(a, "event"))}/attributes?${orgQuery(org, {
          ...range,
          propertyId,
          top: a.top === undefined ? undefined : String(a.top),
          envelope: "1",
        })}`,
      );
    // Every analysis is asked for as { rows, meta }, narrowed by the same scope.
    const groupId = opt(a, "groupId");
    const source = opt(a, "source");
    const zoned = {
      tz: opt(a, "tz"),
      countBy: opt(a, "countBy"),
      traitAt: opt(a, "traitAt"),
      segmentAt: opt(a, "segmentAt"),
    };
    const flags = {
      includeAnonymous: a.includeAnonymous === undefined ? undefined : String(a.includeAnonymous),
      weighted: a.weighted === undefined ? undefined : String(a.weighted),
    };
    const scope = {
      propertyId,
      group: groupId,
      audienceId: opt(a, "audienceId"),
      source,
      envelope: "1",
      ...zoned,
      ...flags,
    };
    if (kind === "series")
      return mgmt(
        c,
        `/analytics/series?${orgQuery(org, { event: str(a, "event"), grain: opt(a, "grain"), by: opt(a, "by"), ...range, ...scope })}`,
      );
    if (kind === "funnel") {
      if (!Array.isArray(a.steps) || a.steps.length < 2)
        throw new Error("steps needs 2 to 5 event names");
      return mgmt(
        c,
        `/analytics/funnel?${orgQuery(org, {
          steps: a.steps.join(","),
          windowSeconds: a.windowSeconds === undefined ? undefined : String(a.windowSeconds),
          by: opt(a, "by"),
          ...range,
          ...scope,
        })}`,
      );
    }
    if (kind === "breakdown")
      return mgmt(
        c,
        `/analytics/breakdown?${orgQuery(org, { event: opt(a, "event"), by: str(a, "by"), cursor: opt(a, "cursor"), ...range, ...scope })}`,
      );
    if (kind === "attribution")
      return mgmt(
        c,
        `/analytics/attribution?${orgQuery(org, {
          model: opt(a, "model"),
          windowDays: a.windowDays === undefined ? undefined : String(a.windowDays),
          days: a.days === undefined ? undefined : String(a.days),
          touch: opt(a, "touch"),
          conversion: opt(a, "conversion"),
          groupBy: opt(a, "groupBy"),
          currency: opt(a, "currency"),
          propertyId,
          envelope: "1",
          tz: zoned.tz,
          ...range,
        })}`,
      );
    if (kind === "query") {
      const q = a.query && typeof a.query === "object" ? (a.query as Record<string, unknown>) : {};
      return mgmt(c, `/analytics/query?${orgQuery(org, { envelope: "1" })}`, {
        method: "POST",
        body: JSON.stringify({
          ...range,
          ...(propertyId ? { propertyId: propertyId.split(",") } : {}),
          ...(scope.audienceId ? { audienceId: scope.audienceId } : {}),
          ...(groupId ? { groupId } : {}),
          ...(source ? { source } : {}),
          ...Object.fromEntries(Object.entries(zoned).filter(([, v]) => v !== undefined)),
          ...(a.includeAnonymous === undefined ? {} : { includeAnonymous: a.includeAnonymous }),
          ...(a.weighted === undefined ? {} : { weighted: a.weighted }),
          ...(opt(a, "cursor") ? { cursor: opt(a, "cursor") } : {}),
          ...q,
        }),
      });
    }
    throw new Error("kind must be series, funnel, usage, breakdown, attribution, events, attributes or query");
  },
};
