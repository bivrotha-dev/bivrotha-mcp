import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "decide_dsr",
  access: "sensitive",
  toolset: "people",
  op: "POST /dsr/{id}/decision",
  preview: (a) =>
    `${String(a.decision)} data subject request ${String(a.id)}: this changes whether and when it runs.`,
  description:
    "Decide a data subject request that waits on the org (POST /dsr/{id}/decision): decision hold, release or refuse, with a reasonCode." +
    "409 when the request is already finished. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The request id" },
      decision: { enum: ["hold", "release", "refuse"] },
      reasonCode: S.str,
      note: S.str,
      confirm: S.confirm,
    },
    ["id", "decision"],
  ),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, id: _i, ...body } = a;
    return mgmt(
      c,
      `/dsr/${enc(str(a, "id"))}/decision?${orgQuery(orgOf(a, c))}`,
      post({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
