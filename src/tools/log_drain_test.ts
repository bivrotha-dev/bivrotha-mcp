import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "log_drain_test",
  access: "write",
  toolset: "config",
  openWorld: true,
  op: "POST /log-drains/{id}/test",
  description:
    "Send one test record to a log drain (POST /log-drains/{id}/test) and answer whether the intake accepted it.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The request id" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/log-drains/${enc(str(a, "id"))}/test?${orgQuery(orgOf(a, c))}`, { method: "POST" }),
};
