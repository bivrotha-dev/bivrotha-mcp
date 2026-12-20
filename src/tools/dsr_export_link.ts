import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "dsr_export_link",
  access: "sensitive",
  toolset: "people",
  op: "POST /dsr/{id}/export",
  preview: (a) => `Create a download link for the personal data of request ${String(a.id)}.`,
  description:
    "A signed, expiring download link for the export of an access request (POST /dsr/{id}/export): ndjson or json, valid ttlSeconds." +
    "The link lets whoever holds it read the person's data. 409 not_exportable when the request is not a finished access request." +
    "Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The request id" },
      format: { enum: ["json", "ndjson"] },
      ttlSeconds: { type: "integer", minimum: 60 },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, id: _i, ...body } = a;
    return mgmt(
      c,
      `/dsr/${enc(str(a, "id"))}/export?${orgQuery(orgOf(a, c))}`,
      post({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
