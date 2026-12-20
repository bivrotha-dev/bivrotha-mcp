import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (sensitive: it sends people's data to a vendor). */
export const tool: Tool = {
  name: "sync_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/sync",
  preview: (a) =>
    a.bindingId
      ? `Send the current members of the audience bound by ${String(a.bindingId)} to destination ${String(a.id)} again.`
      : `Send the current members of every audience bound to destination ${String(a.id)} again.`,
  description:
    "Send the current members of a bound audience to its destination again (initial sync or repair). With bindingId, one binding; without, every binding of the destination (422 no_bindings when it has none). " +
    "The job runs in the background and re-checks consent per member; answers 202 {jobId, total} (a running sync is answered instead of a second one). " +
    "Read progress with get_destination_job. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      bindingId: {
        type: "string",
        description: "The audience binding (omit for every binding of the destination)",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}${a.bindingId ? `/bindings/${enc(str(a, "bindingId"))}` : ""}/sync?${orgQuery(orgOf(a, c))}`,
      post({}),
    ),
};
