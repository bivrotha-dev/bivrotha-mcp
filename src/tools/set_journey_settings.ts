import { mgmt, obj, orgOf, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (AJ-56): the org-wide holdout. */
export const tool: Tool = {
  name: "set_journey_settings",
  access: "sensitive",
  toolset: "audiences",
  op: "PUT /journeys/settings",
  idempotent: true,
  preview: (a) => {
    const g = a.globalHoldout as { pct?: number } | null | undefined;
    const parts = [
      g === null
        ? "remove the org-wide holdout"
        : g
          ? `hold ${String(g.pct)}% of the people out of every journey's sends (they get no message from any journey while it runs)`
          : "",
      a.rotateHoldout === true ? "draw a new holdout group (the comparison restarts)" : "",
      Array.isArray(a.holdoutExempt)
        ? `exempt ${a.holdoutExempt.length} subject(s) from every holdout`
        : "",
      a.frequencyCap !== undefined ? "change the org frequency cap" : "",
    ].filter(Boolean);
    return `Change the org's journey settings: ${parts.join("; ") || "no change"}.`;
  },
  description:
    "Change the org's journey settings (PUT /journeys/settings); a field left out keeps its stored " +
    "value. globalHoldout {pct 1-50, categories?} keeps that share of the people out of every " +
    "journey's sends (only the categories listed when given; a transactional send is never held out), " +
    "null removes it; the group is drawn with a salt kept on later edits, rotateHoldout: true draws " +
    "a new one. holdoutExempt lists subjects (staff, test accounts) no holdout applies to, at most " +
    "1000. frequencyCap, journeyEvents, quietHours, channelDefaults and testSubjects are as in " +
    "get_journey_settings. A holdout withholds messages from real people and costs revenue while it " +
    "runs. Needs confirm: true.",
  inputSchema: obj({
    orgId: S.org,
    globalHoldout: {
      type: ["object", "null"],
      properties: {
        pct: { type: "integer", minimum: 1, maximum: 50 },
        categories: { type: "array", items: { type: "string" }, maxItems: 20 },
      },
      required: ["pct"],
      additionalProperties: false,
    },
    holdoutExempt: { type: "array", items: { type: "string" }, maxItems: 1000 },
    rotateHoldout: { type: "boolean" },
    frequencyCap: { type: ["object", "array", "null"] },
    journeyEvents: { type: "boolean" },
    quietHours: { type: ["object", "null"] },
    channelDefaults: { type: ["object", "null"] },
    testSubjects: { type: "array", items: { type: "string" }, maxItems: 200 },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, ...body } = a;
    if (!Object.keys(body).length) throw new Error("give at least one setting to change");
    return mgmt(c, "/journeys/settings", put({ ...body, orgId: orgOf(a, c) }));
  },
};
