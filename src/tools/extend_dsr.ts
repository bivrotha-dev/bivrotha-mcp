import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "extend_dsr",
  access: "write",
  toolset: "people",
  op: "PATCH /dsr/{id}",
  description:
    "Move the statutory deadline of a data subject request out (PATCH /dsr/{id}), with the reason the person is told." +
    "400 when extendedTo is past the longest extension the jurisdiction allows.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The request id" },
      extendedTo: { type: "string", description: "RFC 3339 time" },
      extensionReason: S.str,
    },
    ["id", "extendedTo", "extensionReason"],
  ),
  run: (a, c) =>
    mgmt(c, `/dsr/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json({ orgId: orgOf(a, c), extendedTo: a.extendedTo, extensionReason: a.extensionReason }),
    }),
};
