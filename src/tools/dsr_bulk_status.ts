import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "dsr_bulk_status",
  access: "read",
  toolset: "people",
  op: "GET /dsr/bulk/{jobId}",
  description:
    "The progress of a bulk data subject request job (GET /dsr/bulk/{jobId}): counts and a page of its requests, from cursor.",
  inputSchema: obj(
    {
      orgId: S.org,
      jobId: S.uuid,
      cursor: S.str,
      limit: { type: "integer", minimum: 1, maximum: 500 },
    },
    ["jobId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/dsr/bulk/${enc(str(a, "jobId"))}?${orgQuery(orgOf(a, c), { cursor: opt(a, "cursor"), limit: a.limit === undefined ? undefined : String(a.limit) })}`,
    ),
};
