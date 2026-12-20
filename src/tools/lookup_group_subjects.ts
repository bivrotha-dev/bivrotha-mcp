import { groupEdge, groupPath } from "./_group.ts";
import { obj, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "lookup_group_subjects",
  access: "read",
  toolset: "people",
  op: "POST /v1/groups/{group}/subjects/lookup",
  edge: true,
  description:
    "The relationship of 1 to 100 people with one group, in request order (POST /v1/groups/{group}/subjects/lookup). More than 100 is a 400 too_many_subjects. Each entry is the same document as get_group_subject.",
  inputSchema: obj(
    {
      group: S.str,
      subjects: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 100 },
      purpose: { type: "string" },
    },
    ["group", "subjects"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      groupPath(str(a, "group"), "/subjects/lookup"),
      post({
        subjects: a.subjects,
        ...(typeof a.purpose === "string" ? { purpose: a.purpose } : {}),
      }),
    ),
};
