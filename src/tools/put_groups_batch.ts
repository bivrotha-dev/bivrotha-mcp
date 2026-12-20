import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "put_groups_batch",
  access: "sensitive",
  toolset: "people",
  op: "POST /profiles/groups/batch",
  destructive: true,
  idempotent: true,
  preview: (a) =>
    `Write ${Array.isArray(a.groups) ? a.groups.length : 0} group(s): traits merge (null removes a trait), members change as given.`,
  description:
    "Write up to 1,000 groups (20,000 member entries in all) in one call. Each group is the body of put_group plus groupId, " +
    "written on its own: results[i] answers group i with status ok or error ({code, message, fields}), so one bad group never " +
    "fails the others. A trait sent as null is removed. observedAt and source apply to a group's traits: a trait whose stored " +
    "time is newer is not written and is listed in skipped. Answers {results, counts}. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      groups: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: {
          type: "object",
          required: ["groupId"],
          properties: {
            groupId: { type: "string", minLength: 1, maxLength: 256 },
            kind: S.str,
            parent: { type: ["string", "null"] },
            traits: { type: "object" },
            members: { type: "array", items: { type: "object" } },
            addMembers: { type: "array", items: { type: "object" } },
            removeMembers: { type: "array", items: { type: "object" } },
            observedAt: { type: "string", format: "date-time" },
            source: { type: "string", minLength: 1, maxLength: 64 },
          },
        },
      },
      confirm: S.confirm,
    },
    ["groups"],
  ),
  run: (a, c) =>
    mgmt(c, `/profiles/groups/batch?${orgQuery(orgOf(a, c))}`, post({ groups: a.groups })),
};
