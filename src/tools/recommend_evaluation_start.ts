import { mgmt, obj, opt, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const CONFIG = {
  type: "object",
  description:
    "A slot configuration: catalog, strategy, filters, rules, limit. Fields sent replace the slot's; without a slot give at least catalog.",
  properties: {
    catalog: S.str,
    strategy: { type: "string" },
    filters: { type: "object" },
    rules: { type: "object" },
    limit: { type: "integer", minimum: 1, maximum: 100 },
  },
  additionalProperties: false,
};

/** Group: recommendations. RC-87: offline evaluation of a slot configuration before it ships. */
export const tool: Tool = {
  name: "recommend_evaluation_start",
  access: "write",
  toolset: "analytics",
  op: "POST /recommend/evaluations",
  description:
    "Evaluate a recommendation slot configuration offline against the current one before shipping it. The engine replays the last `days` days of interactions twice, once per configuration, with only items listed and not yet sold at each held-out time as candidates. `slot` alone evaluates the stored slot against the catalog's popular strategy; `slot` + `config` evaluates the config laid over the slot against the stored slot; `config` alone needs config.catalog and compares with `baseline` or popular. Returns {id, status: queued}: read it with recommend_evaluation_get. One at a time per org (409 evaluation_running). The result ranks configurations; it does not predict the live rate.",
  inputSchema: obj({
    orgId: S.org,
    slot: { type: "string", description: "A stored slot (PUT /catalogs/slots)" },
    config: CONFIG,
    baseline: {
      ...CONFIG,
      description: "What to compare with; default the stored slot, else popular",
    },
    days: { type: "integer", minimum: 7, maximum: 90, description: "Window; default 90" },
    k: { type: "integer", minimum: 1, maximum: 100, description: "Cut-off; default 10" },
  }),
  run: (a, c) => {
    if (!opt(a, "slot") && a.config === undefined) throw new Error("give a slot, a config or both");
    return mgmt(
      c,
      `/recommend/evaluations?${orgQuery(orgOf(a, c))}`,
      post({
        ...(opt(a, "slot") ? { slot: a.slot } : {}),
        ...(a.config !== undefined ? { config: a.config } : {}),
        ...(a.baseline !== undefined ? { baseline: a.baseline } : {}),
        ...(a.days !== undefined ? { days: a.days } : {}),
        ...(a.k !== undefined ? { k: a.k } : {}),
      }),
    );
  },
};
