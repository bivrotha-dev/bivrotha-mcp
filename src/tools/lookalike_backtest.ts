import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "lookalike_backtest",
  access: "write",
  description:
    "Measure how well lookalikes predict: `run` starts a backtest (held-out recent visitors, context-only and full; AUC, log-loss, calibration, top-decile lift vs base rate and a context-only baseline, category and next-item hit rates) and returns its id; `show` reads one.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ["run", "show"] },
      backtestId: S.str,
      params: { type: "object", description: 'Optional, e.g. {"horizonDays":30}' },
    },
    ["action"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const action = str(a, "action");
    if (action === "run")
      return mgmt(c, `/lookalike/backtests?${q}`, post((a.params as object | undefined) ?? {}));
    if (action === "show") return mgmt(c, `/lookalike/backtests/${enc(str(a, "backtestId"))}?${q}`);
    throw new Error("action must be run or show");
  },
};
