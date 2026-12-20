import { enc, mgmt, obj, opt, orgOf, orgQuery, post, put, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "lookalike_seeds",
  access: "write",
  toolset: "analytics",
  output: OUT.lookalike_seeds,
  description:
    'Seeds for similar-to-seed scores and lookalike audiences: list them, add one from a segment, audience, uploaded list, predicate or top-percentile definition (needs at least 50 members; unit group with groupKind seeds from groups of that kind), preview one before saving, set what best_customers means, or remove one. A seed may carry an `exclude` group to be unlike (score = similarity to the seed minus similarity to it; 50 or more members with a vector on each side) and `blockWeights` of its own. Source top_percentile takes `definition`: {metric: revenue|orders|aov|property, property?, windowDays 30..730, percentile 50..99, within?}. `preview` saves nothing and answers member counts ("<50" under 50), a score histogram, separation and audience sizes. `set_best` takes `definition`; by default best_customers is the top 10% by purchase revenue in the last 365 days. A plan allows a number of custom seeds (422 seed_limit past it).',
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ["list", "add", "preview", "set_best", "remove"] },
      name: S.str,
      source: {
        type: "string",
        enum: ["segment", "audience", "list", "predicate", "top_percentile"],
      },
      ref: { type: "string", description: "Segment/audience/list id, or the predicate" },
      definition: {
        type: "object",
        description:
          "source top_percentile, and set_best: who is in the top share. metric revenue, orders, aov or property (with property traits.<key>), windowDays 30..730 (365), percentile 50..99 (90), within an audience id.",
      },
      exclude: {
        type: "object",
        description:
          "A group to be unlike: {source, ref} (or {source: top_percentile, definition}). Not for unit group.",
      },
      blockWeights: {
        type: "object",
        description:
          "This seed's own block weights, e.g. {\"A\": 0.5}; blocks left out keep the index's.",
      },
      seedId: S.str,
      unit: {
        enum: ["person", "group"],
        description: "What the seed is made of: people (default) or groups of groupKind",
      },
      groupKind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
    },
    ["action"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const action = str(a, "action");
    const seed = () => ({
      // a preview names nothing: it is never stored
      name: action === "preview" ? (opt(a, "name") ?? "preview") : str(a, "name"),
      source: str(a, "source"),
      ...(a.definition ? { definition: a.definition } : { ref: str(a, "ref") }),
      ...(a.exclude ? { exclude: a.exclude } : {}),
      ...(a.blockWeights ? { blockWeights: a.blockWeights } : {}),
      ...(a.unit === "group" ? { unit: "group", groupKind: str(a, "groupKind") } : {}),
    });
    if (action === "list") return mgmt(c, `/lookalike/seeds?${q}`);
    if (action === "add") return mgmt(c, `/lookalike/seeds?${q}`, post(seed()));
    if (action === "preview") return mgmt(c, `/lookalike/seeds/preview?${q}`, post(seed()));
    if (action === "set_best")
      return mgmt(c, `/lookalike/seeds/best_customers?${q}`, put({ definition: a.definition }));
    if (action === "remove")
      return mgmt(c, `/lookalike/seeds/${enc(str(a, "seedId"))}?${q}`, { method: "DELETE" });
    throw new Error("action must be list, add, preview, set_best or remove");
  },
};
