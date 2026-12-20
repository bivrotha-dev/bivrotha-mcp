import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audience_versions",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences/{id}/versions",
  description:
    "The saved versions of an audience, newest first: the audience as it was, who changed it and when, the note, the size before and after (null under the k floor) and restoredFrom for a rollback. Pass diff as 'a,b' (two version numbers) to get the paths that differ between two versions instead.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      diff: { type: "string", pattern: "^\\d+,\\d+$" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "id"))}/versions?${orgQuery(orgOf(a, c), { diff: opt(a, "diff") })}`,
    ),
};
