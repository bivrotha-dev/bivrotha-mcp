import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "decide_rights_case",
  access: "sensitive",
  toolset: "people",
  op: "POST /rights/{id}/decision",
  preview: (a) =>
    `${String(a.decision)} rights case ${String(a.id)}: the person is told the outcome.`,
  description:
    "Decide a rights case that was routed to the org (POST /rights/{id}/decision): decision refuse or fulfil, with a reasonCode." +
    "409 when the case is already filed. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The request id" },
      decision: { enum: ["fulfil", "refuse"] },
      reasonCode: S.str,
      confirm: S.confirm,
    },
    ["id", "decision"],
  ),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, id: _i, ...body } = a;
    return mgmt(
      c,
      `/rights/${enc(str(a, "id"))}/decision?${orgQuery(orgOf(a, c))}`,
      post({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
