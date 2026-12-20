import { call, obj, opt } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/status.md, Scheduled maintenance). */
export const tool: Tool = {
  name: "status_maintenance",
  access: "read",
  toolset: "config",
  op: "GET /status/maintenance",
  description:
    "Scheduled maintenance windows that overlap a time range (GET /status/maintenance, public): " +
    "title, components, regions, scheduledFor / scheduledUntil, state (scheduled, in_progress, " +
    "completed, cancelled) and emergency. Check it before a deploy or a bulk import. from " +
    "defaults to now, to to 30 days later.",
  inputSchema: obj({
    from: { type: "string", description: "ISO time" },
    to: { type: "string", description: "ISO time" },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["from", "to"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    // public route: no token needed
    return call(c, `${c.apiUrl}/api/v1/status/maintenance${q.size ? `?${q}` : ""}`, {});
  },
};
