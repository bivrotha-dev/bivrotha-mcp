import { enc, mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences (AJ-26). */
export const tool: Tool = {
  name: "remove_audience_members",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences/{id}/members",
  preview: (a) =>
    `Remove ${Array.isArray(a.subjects) ? a.subjects.length : 0} people from audience ${String(a.audienceId)} and keep them out of its rule until added again. Each gets an audience_exited with cause manual.`,
  description:
    "Remove up to 1,000 people from an audience by hand. A rule audience does not take them back on the " +
    "next event until they are added again. A subject is a key, an e-mail address, hashed_email:<sha256>, " +
    "contact:<token> or ext:<namespace>:<id>.",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      subjects: { ...strs, minItems: 1, maxItems: 1000, description: "The people to remove" },
    },
    ["audienceId", "subjects"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(String(a.audienceId))}/members?${orgQuery(orgOf(a, c))}`,
      post({ remove: a.subjects }),
    ),
};
