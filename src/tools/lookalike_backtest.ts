import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

const weights = {
  type: "object",
  description:
    "Block weights A..F, each 0..1 and relative (only ratios matter). Name only the blocks to change; the rest keep the configured value.",
  additionalProperties: { type: "number", minimum: 0, maximum: 1 },
};
const PRESETS = ["balanced", "cold_start", "behaviour", "unique_inventory"];
const METRICS = ["top_decile_lift", "auc", "log_loss", "category_hit_rate"];

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "lookalike_backtest",
  access: "write",
  toolset: "analytics",
  output: OUT.lookalike_backtest,
  description:
    "Measure how well lookalikes predict. `run` starts a backtest (held-out recent visitors; result has modes full, context_only and context_logistic with AUC, log-loss, calibration and top-decile lift, by_referrer, and per-outcome metrics) and returns its id; give `blockWeights` or `blockWeightsPreset` to test other block weights without touching the live index. `tune` compares a grid of weight candidates (or your own `candidates`) on one held-out set by `metric` and never applies the result: the answer holds candidates, best, current and improvement; apply the best with the lookalike config. `show` reads one run. `series` returns a metric's history as points of id, startedAt and value from the automatic weekly backtests.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ["run", "show", "tune", "series"] },
      backtestId: S.str,
      params: { type: "object", description: 'Optional, e.g. {"horizonDays":30}' },
      blockWeights: weights,
      blockWeightsPreset: { type: "string", enum: PRESETS },
      metric: {
        type: "string",
        description: `tune: ${METRICS.join(", ")} (default top_decile_lift). series: a path into the result such as modes.full.top_decile_lift or outcomes.sizes.hit_at_5.`,
      },
      candidates: {
        type: "array",
        maxItems: 24,
        description: "tune: your own candidates; default is a grid of 16",
        items: obj({ blockWeights: weights }, ["blockWeights"]),
      },
      auto: { type: "boolean", description: "series: only the automatic (true) or manual runs" },
    },
    ["action"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const action = str(a, "action");
    const body = {
      ...((a.params as object | undefined) ?? {}),
      ...(a.blockWeights ? { blockWeights: a.blockWeights } : {}),
      ...(a.blockWeightsPreset ? { blockWeightsPreset: a.blockWeightsPreset } : {}),
    };
    if (action === "run") return mgmt(c, `/lookalike/backtests?${q}`, post(body));
    if (action === "tune")
      return mgmt(
        c,
        `/lookalike/tune?${q}`,
        post({
          ...body,
          ...(typeof a.metric === "string" ? { metric: a.metric } : {}),
          ...(Array.isArray(a.candidates) ? { candidates: a.candidates } : {}),
        }),
      );
    if (action === "series") {
      const s = orgQuery(orgOf(a, c), {
        metric: typeof a.metric === "string" ? a.metric : undefined,
        auto: typeof a.auto === "boolean" ? String(a.auto) : undefined,
      });
      return mgmt(c, `/lookalike/backtests/series?${s}`);
    }
    if (action === "show") return mgmt(c, `/lookalike/backtests/${enc(str(a, "backtestId"))}?${q}`);
    throw new Error("action must be run, show, tune or series");
  },
};
