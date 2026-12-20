import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events (EV-68). */
export const tool: Tool = {
  name: "release_quarantined_events",
  access: "write",
  toolset: "events",
  op: "POST /events/quarantine/release",
  // A dry run only counts; a release puts events into the live pipeline, where they are billed.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Release the events of property ${String(a.propertyId)} held past a daily budget` +
    `${a.eventName ? ` (event ${String(a.eventName)})` : ""} into the live pipeline: up to ${String(a.limit ?? 10000)} are stored and billed now. ` +
    "Run with dryRun: true first to count.",
  description:
    "Release the events the edge held because a rule with onOverBudget \"quarantine\" was over its daily budget (reason policy:over_budget) back into the live pipeline, " +
    "where they are stored and billed. Narrow by eventName and by the time the edge accepted them (from, to); limit is 1..100000 (default 10000). " +
    "Each event keeps its id, so nothing is stored twice. Returns {released, remaining}. dryRun: true counts only; a real release needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      eventName: S.str,
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      limit: { type: "integer", minimum: 1, maximum: 100000 },
      dryRun: { type: "boolean" },
      confirm: S.confirm,
    },
    ["propertyId"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm: _c, confirmationToken: _t, ...rest } = a;
    return mgmt(
      c,
      `/events/quarantine/release?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      post({ reason: "policy:over_budget", ...rest }),
    );
  },
};
