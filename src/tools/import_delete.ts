import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: import runs (EV-97). */
export const tool: Tool = {
  name: "import_delete",
  access: "write",
  toolset: "events",
  op: "DELETE /imports/{id}",
  destructive: true,
  // A dry run only counts; the real undo deletes the run's events.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Undo import run ${a.id}: delete ${a.matched === undefined ? "every event it stored (run with dryRun: true first to count them)" : `the ${a.matched} events it stored`}. ` +
    "They stay restorable for 7 days; profiles, audiences and rollups are recomputed. Events of other runs and live events are untouched.",
  description:
    "Undo an import run: stop it when it is still open and delete every event it stored (the events stay in the 7-day undo copy; profiles, audiences and rollups are recomputed). Always run it with dryRun: true first and tell the user the matched count; then call again with the same id, `matched` set to that count and the user's confirmationToken. When the count changed in between the call is refused. A run of more than 50,000 events is deleted by a job (status deleting, jobId: follow it with job_get).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      dryRun: {
        type: "boolean",
        description: "Count the events the undo would delete; deletes nothing",
      },
      matched: {
        type: "integer",
        minimum: 0,
        description:
          "The count from the dry run; the undo is refused when the run holds another number now",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: async (a, c) => {
    const id = enc(str(a, "id"));
    const org = orgOf(a, c);
    const del = (dry: boolean) =>
      mgmt(c, `/imports/${id}?${orgQuery(org, { dryRun: dry ? "1" : undefined })}`, {
        method: "DELETE",
      });
    if (a.dryRun) return del(true);
    if (typeof a.matched === "number") {
      const now = ((await del(true)) as { matched?: number }).matched ?? 0;
      if (now !== a.matched)
        throw new Error(
          `confirm_mismatch: ${now} events match now, not ${a.matched}; run it with dryRun: true again and confirm the new count`,
        );
    }
    return del(false);
  },
};
