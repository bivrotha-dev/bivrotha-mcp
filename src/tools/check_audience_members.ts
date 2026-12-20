import { enc, mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences (AJ-19: which of many subjects are in an audience). */
export const tool: Tool = {
  name: "check_audience_members",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/{id}/members:check",
  description:
    "Which of up to 1,000 subjects are in an audience now, in one call: {audienceId, checked, members: [{subject, enteredAt}], denied}. Subjects are exact keys (no identity resolution or consent filter here; the edge route of the same name, with a server key, resolves each person and applies consent). A subject sent twice counts once.",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      subjects: { ...strs, minItems: 1, maxItems: 1000, description: "The subjects to check" },
    },
    ["audienceId", "subjects"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(String(a.audienceId))}/members:check?${orgQuery(orgOf(a, c))}`,
      post({ subjects: a.subjects }),
    ),
};
