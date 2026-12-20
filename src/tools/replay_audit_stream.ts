import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (sensitive: the whole audit log is sent to the stream's target again). */
export const tool: Tool = {
  name: "replay_audit_stream",
  access: "sensitive",
  toolset: "config",
  op: "POST /log-drains/{id}/replay",
  preview: (a) =>
    `Send audit stream ${String(a.id)} again from seq ${String(a.afterSeq)}: those audit entries leave the platform a second time.`,
  description:
    "Send an audit stream again (POST /log-drains/{id}/replay): its next delivery carries every audit entry after " +
    "afterSeq, in order, to the same target; 0 replays the whole log. Receivers de-duplicate on seq. Needs " +
    "audit.read and org.manage. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      afterSeq: {
        type: "integer",
        minimum: 0,
        description: "Re-send entries with a seq above this; 0 = from the start",
      },
      confirm: S.confirm,
    },
    ["id", "afterSeq"],
  ),
  run: (a, c) => {
    if (typeof a.afterSeq !== "number" || !Number.isInteger(a.afterSeq) || a.afterSeq < 0)
      throw new Error("afterSeq must be an integer of 0 or more");
    return mgmt(
      c,
      `/log-drains/${enc(str(a, "id"))}/replay?${orgQuery(orgOf(a, c))}`,
      post({ afterSeq: a.afterSeq }),
    );
  },
};
