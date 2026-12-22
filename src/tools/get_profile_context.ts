import { edge, obj, opt, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const TOPICS = [
  "sizes",
  "brands",
  "categories",
  "budget",
  "condition",
  "interests",
  "recent",
  "lifecycle",
  "computed",
  "risk",
];

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "get_profile_context",
  access: "read",
  toolset: "people",
  op: "GET /v1/profiles/{subject}/context",
  edge: true,
  description:
    "One person's profile shaped for a model prompt (MK-90, MK-96): `summary` (a few plain sentences) and `facts` (each stated, inferred or observed, with a confidence and a day), at most maxTokens (64 to 4000, default 400; estimated as bytes / 4). Never holds an identifier, a sensitive category or a computed trait not named ctx_*. " +
    "purpose is personalization (default), recommendations or security. For the first two the person must have granted that purpose and ai_assist (a personalization grant never implies it); without them the answer is access.allowed false with access.missing and no facts. " +
    "purpose=security needs no grant and answers a `risk` block alone: level (unknown, normal, elevated, high), banded security facts and cautions, which are instructions to whoever drafts the reply, never statements about the person; topics other than risk are listed in tokens.droppedTopics. " +
    "version is stable while the context is equal; compare it to skip re-reading. Needs a secret key.",
  inputSchema: obj(
    {
      subject: S.str,
      purpose: {
        type: "string",
        enum: ["personalization", "recommendations", "security"],
        description: "What the context is read for (default personalization)",
      },
      maxTokens: { type: "integer", minimum: 64, maximum: 4000, description: "Default 400" },
      topics: {
        ...strs,
        items: { type: "string", enum: TOPICS },
        description:
          "Keep only these topics (default: all the purpose carries; risk is for purpose=security)",
      },
      locale: { type: "string", description: "BCP 47 tag of the sentences (default en)" },
      format: { type: "string", enum: ["both", "text", "json"], description: "Default both" },
    },
    ["subject"],
  ),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["purpose", "locale", "format"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    if (a.maxTokens !== undefined) q.set("maxTokens", String(a.maxTokens));
    if (Array.isArray(a.topics) && a.topics.length)
      q.set("topics", (a.topics as string[]).join(","));
    return edge(c, `/v1/profiles/${encodeURIComponent(String(a.subject))}/context?${q}`);
  },
};
