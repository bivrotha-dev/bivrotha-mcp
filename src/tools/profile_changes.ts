import { edge, obj, opt, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: events. */
export const tool: Tool = {
  name: "profile_changes",
  access: "read",
  edge: true,
  description:
    "Profile change feed from the edge (PRO-10): audiences entered or left, interests crossed, scores moved, after a cursor. Pass the returned next as after to page. names=legacy returns segment_* kinds.",
  inputSchema: obj({
    after: S.str,
    subject: S.str,
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    names: { type: "string", enum: ["legacy"] },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["after", "subject", "names"]) if (opt(a, k)) q.set(k, opt(a, k)!);
    if (a.limit !== undefined) q.set("limit", String(a.limit));
    return edge(c, `/v1/profiles/changes?${q}`);
  },
};
