import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "recommend",
  access: "read",
  description:
    "Rank candidate items for a subject (co-visitation and interests), excluding seen items. Returns item ids with scores. This calls /audiences/recommend, which takes no actor: agent-aware ranking applies to the edge route POST /v1/recommend.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      purpose: { type: "string", description: "e.g. recommendations or personalization" },
      candidateIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
      seenIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
      limit: { type: "integer", minimum: 1, maximum: 100 },
    },
    ["subject", "purpose", "candidateIds"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/recommend?${orgQuery(orgOf(a, c))}`,
      post({
        subjectId: str(a, "subject"),
        purpose: str(a, "purpose"),
        candidateIds: a.candidateIds,
        ...(a.seenIds ? { seenIds: a.seenIds } : {}),
        ...(a.limit ? { limit: a.limit } : {}),
      }),
    ),
};
