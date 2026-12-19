import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "lookalike_seeds",
  access: "write",
  toolset: "analytics",
  output: OUT.lookalike_seeds,
  description:
    "Seeds for similar-to-seed scores and lookalike audiences: list them, add one from a segment, audience, uploaded list or predicate (needs at least 50 members), or remove one. `best_customers` (top LTV decile) is built in.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ["list", "add", "remove"] },
      name: S.str,
      source: { type: "string", enum: ["segment", "audience", "list", "predicate"] },
      ref: { type: "string", description: "Segment/audience/list id, or the predicate" },
      seedId: S.str,
    },
    ["action"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const action = str(a, "action");
    if (action === "list") return mgmt(c, `/lookalike/seeds?${q}`);
    if (action === "add")
      return mgmt(
        c,
        `/lookalike/seeds?${q}`,
        post({ name: str(a, "name"), source: str(a, "source"), ref: str(a, "ref") }),
      );
    if (action === "remove")
      return mgmt(c, `/lookalike/seeds/${enc(str(a, "seedId"))}?${q}`, { method: "DELETE" });
    throw new Error("action must be list, add or remove");
  },
};
