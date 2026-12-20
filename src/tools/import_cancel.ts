import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: import runs (EV-96). */
export const tool: Tool = {
  name: "import_cancel",
  access: "write",
  toolset: "events",
  op: "POST /imports/{id}/cancel",
  sensitiveWhen: () => true,
  preview: (a) =>
    `Stop import run ${a.id}. Rows already stored stay; the run is final and cannot be resumed.`,
  description:
    "Stop a queued or running import run. Rows already stored stay stored; the run cannot be resumed afterwards (start a new one: rows already stored count as duplicate). Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/imports/${enc(str(a, "id"))}/cancel?${orgQuery(orgOf(a, c))}`, post({})),
};
