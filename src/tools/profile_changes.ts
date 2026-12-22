import { edge, obj, opt, S } from "./_lib.ts";
import { resyncHint } from "./_resync.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "profile_changes",
  access: "read",
  toolset: "people",
  op: "GET /v1/profiles/changes",
  edge: true,
  description:
    'Profile change feed from the edge (PRO-10): audiences entered or left, interests crossed, scores moved, preferences changed, and a person\'s consent changes (consent_changed: what was granted and withdrawn, from where), after a cursor. Pass the returned next as after to page. kinds keeps only those kinds, e.g. ["consent_changed"] or ["state_changed", "computed_crossed"] (a name that is no change kind is a 400 naming kinds). Also written: trait_changed {key, from, to, method}, state_changed {field intent|lifecycle, from, to}, computed_crossed {trait, value, previous, op, threshold, direction}, profile_created {profileId}. An audience_entered / audience_exited carries detail.cause (event, sweep, scores, preferences, manual, definition_change, merge, consent_withdrawn, events_deleted, expired, backfill, audience_deleted) and, for cause event, detail.eventId. names=legacy returns segment_* kinds. The feed keeps 7 days: an after older than that is a tool error cursor_expired that names where to continue (resyncFrom.after); read the people again (profile lookup or the profiles export), then call again with after=<resyncFrom.after>.',
  inputSchema: obj({
    after: S.str,
    subject: S.str,
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    names: { type: "string", enum: ["legacy"] },
    kinds: { type: "array", items: { type: "string" }, maxItems: 20 },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["after", "subject", "names"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    if (Array.isArray(a.kinds) && a.kinds.length) q.set("kinds", a.kinds.join(","));
    if (a.limit !== undefined) q.set("limit", String(a.limit));
    return edge(c, `/v1/profiles/changes?${q}`).catch((e: unknown) => {
      throw resyncHint(e);
    });
  },
};
