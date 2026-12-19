import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "set_labels",
  access: "write",
  toolset: "people",
  op: "PATCH /labels/{kind}/{id}",
  idempotent: true,
  description:
    "Set the name (flags, connectors, properties, api-keys, alert-channels), description and/or " +
    "replace the labels of one resource (PATCH /labels/{kind}/{id}; send labels {} to clear).",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: S.str,
      id: S.str,
      name: S.str,
      description: S.str,
      labels: { type: "object", additionalProperties: { type: "string" } },
    },
    ["kind", "id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/labels/${enc(str(a, "kind"))}/${str(a, "id").split("/").map(enc).join("/")}?${orgQuery(orgOf(a, c))}`,
      {
        method: "PATCH",
        ...json({
          ...(a.name !== undefined ? { name: a.name } : {}),
          ...(a.description !== undefined ? { description: a.description } : {}),
          ...(a.labels !== undefined ? { labels: a.labels } : {}),
        }),
      },
    ),
};
