import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const STATES = ["ok", "degraded", "failing", "needs_reauth", "paused"];

/** Group: destinations. */
export const tool: Tool = {
  name: "destination_health",
  access: "read",
  toolset: "config",
  op: "GET /destinations",
  description:
    "Destinations by health (GET /destinations?filter[health]=...): each answers health {state, since, " +
    "lastError, lastErrorStatus, consecutiveFailures, paused, pausedUntil, failingAfter, pauseAfter, " +
    "degradedRate}. States: ok, degraded, failing (20 failed batches in a row), needs_reauth (5 batches " +
    "refused with 401 or 403) and paused (events held up to 72 hours, one probe batch every 15 minutes). " +
    "Without `states` it lists the ones that are not ok. Fix the receiver or credentials, then " +
    "resume_destination.",
  inputSchema: obj({
    orgId: S.org,
    states: {
      type: "array",
      items: { type: "string", enum: STATES },
      description: "Health states to list; default degraded, failing, needs_reauth and paused",
    },
  }),
  run: async (a, c) => {
    const states =
      Array.isArray(a.states) && a.states.length
        ? (a.states as string[])
        : STATES.filter((s) => s !== "ok");
    return mgmt(
      c,
      `/destinations?${orgQuery(orgOf(a, c), { "filter[health]": states.join(",") })}`,
    );
  },
};
