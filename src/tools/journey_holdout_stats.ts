import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (AJ-56): the org-wide holdout. */
export const tool: Tool = {
  name: "journey_holdout_stats",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/holdout/stats",
  description:
    "The org-wide holdout against the people messaged (GET /journeys/holdout/stats), over every " +
    "journey, for 1 to 5 goal events: per goal, people, conversions and revenue of the held-out " +
    "group and of everyone messaged, lift with its 95% interval, pValue, significant and lowSample. " +
    "from and to bound when people entered a journey (default the last 30 days), windowSecs how " +
    "long after their first entry a goal counts (default 604800), category narrows to journeys " +
    "that send it.",
  inputSchema: obj(
    {
      orgId: S.org,
      goals: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 5,
        description: "The events to measure",
      },
      from: { ...S.str, description: "Only people who entered at or after this ISO time" },
      to: { ...S.str, description: "Only people who entered before this ISO time" },
      windowSecs: { type: "integer", minimum: 60, maximum: 31536000 },
      category: S.str,
    },
    ["goals"],
  ),
  run: (a, c) => {
    const goals = Array.isArray(a.goals) ? (a.goals as unknown[]).map(String) : [];
    if (!goals.length) throw new Error("goals: name at least one event");
    const q = orgQuery(orgOf(a, c), {
      from: opt(a, "from"),
      to: opt(a, "to"),
      windowSecs: typeof a.windowSecs === "number" ? String(a.windowSecs) : undefined,
      category: opt(a, "category"),
    });
    for (const g of goals) q.append("goal", g);
    return mgmt(c, `/journeys/holdout/stats?${q}`);
  },
};
