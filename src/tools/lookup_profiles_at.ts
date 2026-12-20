import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "lookup_profiles_at",
  access: "read",
  toolset: "people",
  op: "POST /profiles/lookup",
  description:
    "Several profiles as they were at a past time (POST /profiles/lookup {subjects, at}): the same answer as lookup_profile with `at`, for a batch.",
  inputSchema: obj(
    {
      orgId: S.org,
      subjects: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 100 },
      at: { type: "string", description: "RFC 3339 time in the past" },
    },
    ["subjects", "at"],
  ),
  run: (a, c) =>
    mgmt(c, `/profiles/lookup?${orgQuery(orgOf(a, c))}`, post({ subjects: a.subjects, at: a.at })),
};
