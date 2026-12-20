import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_stats",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/{id}/stats",
  description:
    "Per-step outcomes of a journey (GET /journeys/{id}/stats): how many subjects entered, are " +
    "waiting, passed, were suppressed by consent or frequency, or exited at each step. With goal " +
    "(an event name) it adds treatment against holdout and the conversion of each step; a journey with a goal in " +
    "its definition answers that without goal: conversions inside the goal's window, revenue per currency, " +
    "lift with its 95% interval, pValue, lowSample, and with grain a series by entry time. from and to bound " +
    "the entry time, version limits the answer to one journey version.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      goal: { ...S.str, description: "An event name: adds treatment vs holdout conversion" },
      windowSecs: {
        type: "integer",
        minimum: 60,
        maximum: 31536000,
        description: "With goal: seconds after entering within which it counts (default 604800)",
      },
      from: { ...S.str, description: "Only enrolments that entered at or after this ISO time" },
      to: { ...S.str, description: "Only enrolments that entered at or before this ISO time" },
      grain: { type: "string", enum: ["hour", "day", "week"] },
      version: { type: "integer", minimum: 1, description: "Only this journey version" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/stats?${orgQuery(orgOf(a, c), {
        goal: opt(a, "goal"),
        windowSecs: typeof a.windowSecs === "number" ? String(a.windowSecs) : undefined,
        from: opt(a, "from"),
        to: opt(a, "to"),
        grain: opt(a, "grain"),
        version: typeof a.version === "number" ? String(a.version) : undefined,
      })}`,
    ),
};
