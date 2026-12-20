import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations (docs/recommendations.md, "Search"). */
export const tool: Tool = {
  name: "recommend_query",
  access: "read",
  toolset: "audiences",
  op: "POST /recommend",
  description:
    "Recommend items for a search (POST /api/v1/recommend with query). Without candidateIds the " +
    "catalog rows whose title, brand or category match the text are the candidates, ordered by text " +
    "relevance blended with the person's taste (personalWeight, default 0.5; strategy for_query). With " +
    "candidateIds or candidates it re-ranks your own search hits and damps taste that does not fit the " +
    "query (each item's scores.query). Token matching only: no typo tolerance or synonyms. The query " +
    "text is used for this read only and is not stored. offset (0 to 900) pages; total is the number " +
    "of candidates kept.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      query: { type: "string", minLength: 1, maxLength: 256 },
      searchId: { type: "string", maxLength: 128 },
      catalog: S.str,
      slot: S.str,
      candidateIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
      personalWeight: { type: "number", minimum: 0, maximum: 1 },
      offset: { type: "integer", minimum: 0, maximum: 900 },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 100,
        description: "1 to 100 (the edge allows up to 1000 only with candidateIds or candidates)",
      },
      filters: { type: "object" },
      purpose: { type: "string", description: "default personalization" },
    },
    ["subject", "query"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/recommend?${orgQuery(orgOf(a, c))}`,
      post({
        subject: str(a, "subject"),
        query: str(a, "query"),
        purpose: typeof a.purpose === "string" && a.purpose ? a.purpose : "personalization",
        ...(a.searchId ? { searchId: a.searchId } : {}),
        ...(a.catalog ? { catalog: a.catalog } : {}),
        ...(a.slot ? { slot: a.slot } : {}),
        ...(a.candidateIds ? { candidateIds: a.candidateIds } : {}),
        ...(a.personalWeight !== undefined ? { personalWeight: a.personalWeight } : {}),
        ...(a.offset !== undefined ? { offset: a.offset } : {}),
        ...(a.limit ? { limit: a.limit } : {}),
        ...(a.filters ? { filters: a.filters } : {}),
      }),
    ),
};
