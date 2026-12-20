import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations. */
export const tool: Tool = {
  name: "get_destination_job",
  access: "read",
  toolset: "config",
  op: "GET /destinations/{id}/jobs/{jobId}",
  description:
    "Progress of a destination job (GET /destinations/{id}/jobs/{jobId}): a replay, an initial sync or a reconcile. " +
    "Answers kind, status (running, done, failed) and the counts total, enqueued, sent, failed, retrying and skipped, read from the delivery log.",
  inputSchema: obj(
    { orgId: S.org, id: S.uuid, jobId: { type: "string", description: "A jobId or replayId" } },
    ["id", "jobId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/jobs/${enc(str(a, "jobId"))}?${orgQuery(orgOf(a, c))}`,
    ),
};
