import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "dsr_bulk",
  access: "sensitive",
  toolset: "people",
  op: "POST /dsr/bulk",
  preview: (a) =>
    `File ${String(a.kind)} requests for ${Array.isArray(a.subjects) ? a.subjects.length : 0} subjects: they run now and a delete cannot be undone.`,
  description:
    "File one data subject request for each of up to many subjects (POST /dsr/bulk): answers 202 with the job." +
    "Read the progress with dsr_bulk_status. A delete cannot be undone. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: {
        enum: ["access", "delete", "opt_out", "rectify", "restrict", "object", "portability"],
      },
      subjects: { type: "array", items: { type: "string" }, minItems: 1 },
      confirm: S.confirm,
    },
    ["kind", "subjects"],
  ),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, id: _i, ...body } = a;
    return mgmt(c, `/dsr/bulk?${orgQuery(orgOf(a, c))}`, post({ ...body, orgId: orgOf(a, c) }));
  },
};
