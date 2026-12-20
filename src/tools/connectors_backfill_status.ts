import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors. */
export const tool: Tool = {
  name: "connectors_backfill_status",
  access: "read",
  toolset: "config",
  op: "GET /connectors/{connector}/{sourceKey}/backfill",
  description:
    "The latest backfill of a connector source (GET /connectors/{connector}/{sourceKey}/backfill): its state, window and counts; jobId names one.",
  inputSchema: obj(
    {
      orgId: S.org,
      connector: S.str,
      sourceKey: S.str,
      jobId: S.str,
    },
    ["connector", "sourceKey"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/connectors/${enc(str(a, "connector"))}/${enc(str(a, "sourceKey"))}/backfill?${orgQuery(orgOf(a, c), { jobId: opt(a, "jobId") })}`,
    ),
};
