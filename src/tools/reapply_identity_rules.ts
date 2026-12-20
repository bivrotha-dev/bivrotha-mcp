import { enc, mgmt, obj, opt, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "reapply_identity_rules",
  access: "write",
  toolset: "people",
  op: "POST /identity/rules/reapply",
  // A dry run (the default) only counts; a real run splits merges in bulk and cannot be undone in bulk.
  sensitiveWhen: (a) => a.dryRun === false,
  preview: (a) =>
    `Split every existing merge the active identity rules forbid${typeof a.days === "number" ? ` (made in the last ${a.days} days)` : ""}, ` +
    "newest first. Events and state move back to the profiles they came from. It cannot be undone in bulk: " +
    "the same people join again only on their next observation, if the rules allow it.",
  description:
    "Split the existing merges the ACTIVE identity rules forbid (POST /identity/rules/reapply, EV-82); saving rules never touches what is already joined. " +
    "dryRun is true by default and answers what preview_identity_rules answers for the active rules (wouldNotMerge and samples). " +
    "dryRun false starts a background job, answers {jobId} and needs the user's confirmation (confirm: true, then the confirmationToken); follow it with jobId, " +
    "which reads GET /identity/rules/reapply/{jobId}: status queued, running, done (result: split, skipped, eventsMoved, remaining), failed or cancelled. " +
    "It only splits and never makes a merge. days limits it to merges made in the last N days (1 to 3650; default every merge); limit is the most merges one job splits (1 to 10000, default 1000). " +
    "Give jobId alone to read a job.",
  inputSchema: obj({
    orgId: S.org,
    dryRun: { type: "boolean", description: "true (default): count only; false: split, as a job" },
    days: { type: "integer", minimum: 1, maximum: 3650 },
    limit: { type: "integer", minimum: 1, maximum: 10000 },
    jobId: { type: "string", format: "uuid", description: "Read this job instead of starting one" },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const org = orgQuery(orgOf(a, c));
    const jobId = opt(a, "jobId");
    if (jobId) return mgmt(c, `/identity/rules/reapply/${enc(jobId)}?${org}`);
    return mgmt(
      c,
      `/identity/rules/reapply?${org}`,
      post({
        dryRun: a.dryRun === false ? false : true,
        ...(a.days !== undefined ? { days: a.days } : {}),
        ...(a.limit !== undefined ? { limit: a.limit } : {}),
      }),
    );
  },
};
