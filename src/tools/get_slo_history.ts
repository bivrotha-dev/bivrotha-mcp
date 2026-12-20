import { enc, mgmt, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/status.md, How it is measured). */
export const tool: Tool = {
  name: "get_slo_history",
  access: "read",
  toolset: "config",
  op: "GET /status/slos/{id}/history",
  description:
    "One published SLO's attainment per month (GET /status/slos/{id}/history, public), oldest " +
    "first: attainment 0..1, windows measured and whether it met the objective. id is e.g. " +
    "ingest_availability, lookup_latency, lookup_availability, flags_availability, " +
    "destinations_availability or delivery_delay. A month nothing was measured has null values.",
  inputSchema: obj(
    { id: S.str, months: { type: "integer", minimum: 1, maximum: 24, description: "Default 12" } },
    ["id"],
  ),
  run: (a, c) => {
    const months = typeof a.months === "number" ? `?months=${a.months}` : "";
    return mgmt(c, `/status/slos/${enc(str(a, "id"))}/history${months}`);
  },
};
