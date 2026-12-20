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
    "Analytics: kind=series (event count over time; event, grain hour|day, default day), funnel (2-10 steps, windowSeconds up to 90 days, range up to 366 days (180 and 184 with unit item); stepWindows, order sequence|strict|any, exclude, matchOn attr.<key>, interval day|week|month answers { steps, series }, countBy person|subject|session|group; each step has medianSeconds and p90Seconds), retention (cohorts, periods, startEvent, returnEvent, grain day|week|month, mode on|on_or_after, cohortBy; up to 53 cohorts and 52 periods), paths (event, direction, pathSteps up to 10, limit up to 200, exclude, label, withinSeconds, graph: true answers { nodes, edges }), active (daily, weekly and monthly active people and DAU/MAU stickiness per day, from/to, events, windowDays 28|30), usage (events per day by outcome; days), attribution (conversions credited to touches: UTM, click-id, referrer, referral codes and declared touch types such as a partner or a code; model first|last|linear|position_based|time_decay with halfLifeDays, windowDays, days or from/to (at most 92 days), touch, conversion (any event: one outside the property's conversion list, or with where and valueAttr, is read from the events themselves), where (conditions on the conversion event, each dimension:op:value, e.g. attr.plan:eq:pro), valueAttr (revenue or attr.<key>), groupBy channel|source|campaign|code|touch_type|touch_id|link or meta.<key> for campaign links (touch_id gives one row per partner or code), link, touchSource, includeExposure for views (the answer then has an exposure block), channel (a sales channel), split channel; the org's channel rules rename channels, see get_attribution_settings), attribution_paths (the sequences of touches before a conversion, one row per path with conversions and revenue; the attribution arguments plus channel, campaign and limit up to 200), breakdown (event split by one dimension `by`: country, source, utm_source, segment, attr.<key>, trait.<key>, flag.<key>: the variant the person was exposed to before the event, at most 3 different flag dimensions per query...) or query (the POST /analytics/query body in `query`; its own kind is events (groupBy, filters, measure), funnel, retention, paths, time_to_convert or ltv, with per-step where filters; see docs/analytics.md). propertyId (one id or a comma-separated list), groupId (only events that name that group; `by` and groupBy accept `group` too) and audienceId narrow every kind; `by` also splits a series or funnel into groups. from/to are RFC 3339 times. Answers { rows, meta, nextCursor? }: meta says how fresh the data is (asOf, rolledUpTo, partial) and whether a limit cut the rows (rowsTruncated). When more rows exist, nextCursor is set: send it back as `cursor` with the same arguments for the next page (breakdown, and query of kind events; up to 100,000 rows deep). tz (an IANA zone; default the org's analytics zone) cuts days and weeks and makes a date-only from/to that zone's midnight; countBy person|subject says what a people figure counts (default person: one per profile); traitAt and segmentAt (event|latest) read trait and segment dimensions as they were at each event; attribution takes currency (an ISO 4217 code) and otherwise answers one block per currency. Query measures also include min, max, median, p99, distinct, p90, per_person and {ratio:[a,b]}, with compareTo and cumulative. kind=events lists the event names with count, firstSeen, lastSeen and a 7-day trend (from, to, propertyId, limit up to 1000); kind=attributes (with event) lists the attributes that event carries: type, fillRate, distinctApprox, topValues (only values 5 or more sampled events carry), sensitive and declared, for building attr.<key> breakdowns and filters. includeAnonymous adds the events the edge counted without a profile; weighted=false returns raw counts of sampled events. kind=subscriptions answers subscription metrics from the subscription events (from, to, grain month|week, by plan|channel, currency, propertyId): per currency, recurring revenue per period with its movements (new, reactivated, expansion, contraction, churned, mrrStart, mrrEnd, activeSubscriptions), plus trials (conversion per cohort) and churn (paid churn per cohort). unit (subject, the default, or group:<kind> such as group:store) makes funnel, retention, breakdown and query count groups of that kind in place of people (retention at most 92 days; meta.ungrouped counts the events with no group of the kind; group.<trait>, group.id and group.kind are dimensions). unit item (funnel and time_to_convert) counts items in place of people: key names an item (up to 3 attributes, default item_id; item_id,channel measures each channel's listing on its own), `by` also takes owner, price_band (edges from priceBands, default 10,25,50,100,250) and channel. kind=time_to_convert (start, goal, windowSeconds up to 90 days, 180 with unit item) answers starts, converted, p50, p90, mean and a histogram; cohort day|week|month and within (up to 5 numbers of days, comma-separated) add groups [{cohort, by, starts, converted, p50Seconds, p90Seconds, within, complete}], e.g. sell-through of a listing week at 30, 60 and 90 days: start listing_published, goal listing_sold, unit item, cohort week, within 30,60,90. A share is null while the cohort is younger than that many days. by (funnel) and groupBy (kind query) accept group:<kind>, the groups of that kind a person is a member of (a person in several counts in each: meta.multiGroupSubjects). Unmet demand is the search_gaps tool; two groups side by side the compare_groups tool. Larger results are asynchronous (`bivrotha query json --async` or POST /analytics/query?async=1) and are not run by this tool.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: {
        enum: [
          "series",
          "funnel",
          "retention",
          "paths",
          "active",
          "usage",
          "breakdown",
          "attribution",
          "attribution_paths",
          "query",
          "events",
          "attributes",
          "subscriptions",
          "time_to_convert",
        ],
      },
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
      start: { type: "string", description: "time_to_convert: the start event" },
      goal: {
        type: "string",
        description: "time_to_convert: the goal event (default: the property's primary conversion)",
      },
      key: {
        type: "string",
        description:
          "unit item: the attributes that name an item, comma-separated, up to 3 (default item_id)",
      },
      priceBands: {
        type: "string",
        description:
          "unit item: edges of the price_band dimension, comma-separated and rising (default 10,25,50,100,250)",
      },
      cohort: {
        enum: ["day", "week", "month"],
        description:
          "time_to_convert: group the starts by the day, week or month of the start event",
      },
      within: {
        type: "string",
        description:
          "time_to_convert: the share converted within each of these days, comma-separated, up to 5 (the window grows to the longest)",
      },
      steps: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 10 },
      stepWindows: {
        type: "string",
        description:
          "funnel: seconds each step may follow the one before, comma-separated, one per step after the first (empty to skip one)",
      },
      order: {
        enum: ["sequence", "strict", "any"],
        description: "funnel: how the steps follow each other (default sequence)",
      },
      exclude: {
        type: "string",
        description:
          "funnel (up to 3 events that drop a start) and paths (up to 20 events left out): comma-separated event names",
      },
      matchOn: { type: "string", description: "funnel: attr.<key> every step must share" },
      interval: {
        enum: ["day", "week", "month"],
        description: "funnel: also answer one funnel per bucket of the first step",
      },
      periods: {
        type: "integer",
        minimum: 1,
        maximum: 52,
        description: "retention: periods after the cohort's (default 7)",
      },
      cohorts: {
        type: "integer",
        minimum: 1,
        maximum: 53,
        description: "retention: number of cohorts (default 7)",
      },
      startEvent: {
        type: "string",
        description: "retention: the event that puts a person in a cohort (default any)",
      },
      returnEvent: {
        type: "string",
        description: "retention: the event that counts as coming back (default any)",
      },
      mode: {
        enum: ["on", "on_or_after"],
        description: "retention: active in period k, or in period k or later",
      },
      cohortBy: {
        enum: ["first_seen", "first_start_event"],
        description: "retention: how a person joins a cohort",
      },
      direction: {
        enum: ["next", "prev"],
        description: "paths: after (default) or before the event",
      },
      pathSteps: {
        type: "integer",
        minimum: 1,
        maximum: 10,
        description: "paths: how many steps to follow (default 1)",
      },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 1000,
        description:
          "paths and attribution_paths: most rows returned (default 25, at most 200); events: most event names (at most 1000)",
      },
      label: {
        type: "string",
        description: "paths: attr.<key> or a dimension a step is labelled with",
      },
      withinSeconds: {
        type: "integer",
        minimum: 1,
        description: "paths: a step further than this from the anchor is null",
      },
      graph: { type: "boolean", description: "paths: answer { nodes, edges } for a flow diagram" },
      events: {
        type: "string",
        description: "active: only these events, comma-separated, up to 20",
      },
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      grain: {
        enum: ["hour", "day", "h", "d", "hourly", "daily", "week", "month"],
        default: "day",
        description: "series: hour or day; retention: day, week or month",
      },
      windowSeconds: { type: "integer", minimum: 1 },
      model: {
        enum: ["first", "last", "linear", "position_based", "time_decay"],
        description: "attribution: the credit model (default last)",
      },
      halfLifeDays: {
        type: "integer",
        minimum: 1,
        maximum: 90,
        description: "attribution: half-life of the time_decay model, in days (default 7)",
      },
      windowDays: {
        type: "integer",
        minimum: 1,
        maximum: 90,
        description:
          "attribution: lookback for touches (default 30); active: the monthly window, 28 or 30 (default 28)",
      },
      touch: {
        type: "string",
        description:
          "attribution: comma-separated touch types to credit (marketing and declared types)",
      },
      conversion: {
        type: "string",
        description:
          "attribution: only conversions of this event. Any event; one outside the property's conversion list is read from the events",
      },
      where: {
        type: "array",
        items: { type: "string" },
        maxItems: 10,
        description:
          "attribution: only events that meet every condition are conversions, each <dimension>:<op>:<value> (op eq, neq, in, contains, exists, gt, lt), e.g. attr.plan:eq:pro. Needs conversion",
      },
      valueAttr: {
        type: "string",
        description:
          "attribution: the value of a conversion, revenue or attr.<key> of a number the event carries (default none: a count). Needs conversion",
      },
      channel: {
        type: "string",
        description:
          "attribution: only conversions whose event happened in this sales channel (a lower-case slug); attribution_paths: only paths with a touch of this channel",
      },
      campaign: {
        type: "string",
        description: "attribution_paths: only paths with a touch of this campaign",
      },
      link: {
        type: "string",
        description: "attribution: only conversions credited to touches of this campaign link ref",
      },
      touchSource: {
        enum: ["url", "attribute", "event", "code", "link"],
        description:
          "attribution: only touches read from this source (code: coupon codes, link: campaign links)",
      },
      includeExposure: {
        type: "boolean",
        description:
          "attribution: exposure touches (views with no click) share the credit by their weight; the answer's exposure block is always there",
      },
      groupBy: {
        anyOf: [
          { enum: ["channel", "source", "campaign", "code", "touch_type", "touch_id", "link"] },
          { type: "string", pattern: "^meta\\.[A-Za-z0-9_.-]{1,64}$" },
        ],
        description:
          "attribution: how rows group (default channel); link is one row per campaign link ref, meta.<key> one per value of a key of the link's meta",
      },
      split: {
        enum: ["channel"],
        description:
          "attribution: `channel` adds salesChannels, the credited conversions split by the sales channel of their event",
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
      tz: {
        type: "string",
        description: "IANA time zone of days, weeks and the range, e.g. America/New_York",
      },
      unit: {
        type: "string",
        pattern: "^(subject|item|group:[a-z][a-z0-9_]{0,31})$",
        description:
          "funnel, retention, breakdown, query: count people (subject, default) or groups of a kind (group:store); funnel and time_to_convert: items (item)",
      },
      currency: {
        type: "string",
        description: "attribution and subscriptions: only this ISO 4217 currency",
      },
      countBy: {
        enum: ["person", "subject", "session", "group"],
        description:
          "What people figures count (default person); session and group only for a funnel",
      },
      traitAt: {
        enum: ["event", "latest"],
        description: "trait dimensions as at each event, or now (default latest)",
      },
      segmentAt: {
        enum: ["event", "latest"],
        description: "segment dimensions as at each event, or now (default latest)",
      },
      includeAnonymous: {
        type: "boolean",
        description:
          "series (day), breakdown (by country or event) and query of kind events: add the events accepted without a profile, counted per UTC day and never stored; rows gain `anonymous`. Only a count, in UTC",
      },
      weighted: {
        type: "boolean",
        description:
          "false returns the raw counts of the kept events instead of counts weighted by the sample rate",
      },
      top: {
        type: "integer",
        minimum: 1,
        maximum: 25,
        description: "attributes: top values per attribute",
      },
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
    // per-kind caps of `limit`: the schema allows the largest (events), the server caps paths at 200
    if (
      (kind === "paths" || kind === "attribution_paths") &&
      typeof a.limit === "number" &&
      a.limit > 200
    )
      throw new Error(`limit is at most 200 for kind=${kind}`);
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
      unit: opt(a, "unit"),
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
    if (kind === "subscriptions")
      return mgmt(
        c,
        `/analytics/subscriptions?${orgQuery(org, { by: opt(a, "by"), grain: opt(a, "grain"), currency: opt(a, "currency"), propertyId, envelope: "1", ...range })}`,
      );
    if (kind === "series")
      return mgmt(
        c,
        `/analytics/series?${orgQuery(org, { event: str(a, "event"), grain: opt(a, "grain"), by: opt(a, "by"), ...range, ...scope })}`,
      );
    if (kind === "funnel") {
      if (!Array.isArray(a.steps) || a.steps.length < 2)
        throw new Error("steps needs 2 to 10 event names");
      return mgmt(
        c,
        `/analytics/funnel?${orgQuery(org, {
          steps: a.steps.join(","),
          windowSeconds: a.windowSeconds === undefined ? undefined : String(a.windowSeconds),
          stepWindows: opt(a, "stepWindows"),
          order: opt(a, "order"),
          exclude: opt(a, "exclude"),
          matchOn: opt(a, "matchOn"),
          interval: opt(a, "interval"),
          by: opt(a, "by"),
          key: opt(a, "key"),
          priceBands: opt(a, "priceBands"),
          ...range,
          ...scope,
        })}`,
      );
    }
    if (kind === "time_to_convert")
      return mgmt(
        c,
        `/analytics/time-to-convert?${orgQuery(org, {
          start: str(a, "start"),
          goal: opt(a, "goal"),
          windowSeconds: a.windowSeconds === undefined ? undefined : String(a.windowSeconds),
          key: opt(a, "key"),
          priceBands: opt(a, "priceBands"),
          cohort: opt(a, "cohort"),
          within: opt(a, "within"),
          by: opt(a, "by"),
          ...range,
          ...scope,
        })}`,
      );
    if (kind === "retention")
      return mgmt(
        c,
        `/analytics/retention?${orgQuery(org, {
          from: (range.from ?? new Date(Date.now() - 7 * 86_400_000).toISOString()).slice(0, 10),
          cohorts: a.cohorts === undefined ? undefined : String(a.cohorts),
          periods: a.periods === undefined ? undefined : String(a.periods),
          startEvent: opt(a, "startEvent"),
          returnEvent: opt(a, "returnEvent"),
          grain: opt(a, "grain"),
          mode: opt(a, "mode"),
          cohortBy: opt(a, "cohortBy"),
          by: opt(a, "by"),
          ...scope,
        })}`,
      );
    if (kind === "paths")
      return mgmt(
        c,
        `/analytics/paths?${orgQuery(org, {
          event: str(a, "event"),
          direction: opt(a, "direction"),
          steps: a.pathSteps === undefined ? undefined : String(a.pathSteps),
          limit: a.limit === undefined ? undefined : String(a.limit),
          exclude: opt(a, "exclude"),
          label: opt(a, "label"),
          withinSeconds: a.withinSeconds === undefined ? undefined : String(a.withinSeconds),
          ...(a.graph === true ? { format: "graph" } : {}),
          by: opt(a, "by"),
          ...range,
          ...scope,
        })}`,
      );
    if (kind === "active")
      return mgmt(
        c,
        `/analytics/active?${orgQuery(org, {
          events: opt(a, "events"),
          windowDays: a.windowDays === undefined ? undefined : String(a.windowDays),
          propertyId,
          envelope: "1",
          ...range,
        })}`,
      );
    if (kind === "breakdown")
      return mgmt(
        c,
        `/analytics/breakdown?${orgQuery(org, { event: opt(a, "event"), by: str(a, "by"), cursor: opt(a, "cursor"), ...range, ...scope })}`,
      );
    if (kind === "attribution" || kind === "attribution_paths") {
      const paths = kind === "attribution_paths";
      const q = orgQuery(org, {
        model: opt(a, "model"),
        halfLifeDays: a.halfLifeDays === undefined ? undefined : String(a.halfLifeDays),
        windowDays: a.windowDays === undefined ? undefined : String(a.windowDays),
        days: a.days === undefined ? undefined : String(a.days),
        touch: opt(a, "touch"),
        conversion: opt(a, "conversion"),
        valueAttr: opt(a, "valueAttr"),
        groupBy: opt(a, "groupBy"),
        currency: opt(a, "currency"),
        link: opt(a, "link"),
        source: opt(a, "touchSource"),
        includeExposure: a.includeExposure === true ? "true" : undefined,
        channel: opt(a, "channel"),
        by: opt(a, "split"),
        propertyId,
        envelope: "1",
        tz: zoned.tz,
        ...(paths
          ? {
              campaign: opt(a, "campaign"),
              limit: a.limit === undefined ? undefined : String(a.limit),
            }
          : {}),
        ...range,
      });
      // `where` repeats: one parameter per condition
      if (Array.isArray(a.where))
        for (const w of a.where) if (typeof w === "string" && w) q.append("where", w);
      return mgmt(c, `/analytics/attribution${paths ? "/paths" : ""}?${q}`);
    }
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
    throw new Error(
      "kind must be series, funnel, retention, paths, active, usage, breakdown, attribution, attribution_paths, events, attributes, subscriptions, time_to_convert or query",
    );
  },
};
