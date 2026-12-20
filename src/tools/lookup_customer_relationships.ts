import { groupEdge, storePath } from "./_group.ts";
import { obj, post } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: up to 100 customers' relationships with the store. */
export const tool: Tool = {
  name: "lookup_customer_relationships",
  op: "POST /v1/groups/{group}/subjects/lookup",
  access: "read",
  toolset: "people",
  group: true,
  groupOnly: true,
  groupScope: "group:relationship",
  description:
    "The relationship of 1 to 100 customers with this store, in request order (POST /v1/groups/{group}/subjects/lookup). More than 100 is a 400 too_many_subjects. Each entry is the same document as get_customer_relationship. Needs the scope group:relationship.",
  inputSchema: obj(
    {
      subjects: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 100 },
      purpose: { type: "string" },
    },
    ["subjects"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, "/subjects/lookup"),
      post({
        subjects: a.subjects,
        ...(typeof a.purpose === "string" ? { purpose: a.purpose } : {}),
      }),
    ),
};
