import { mgmt, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/status.md, How it is measured). */
export const tool: Tool = {
  name: "get_probe_windows",
  access: "read",
  toolset: "config",
  op: "GET /status/probes",
  description:
    "The external prober's results (GET /status/probes, public): per component and region, the " +
    "probes sent, how many failed (unexpected status or over 10 s) and the probe latency, in " +
    "5-minute windows (bucket 5m, at most 31 days) or hourly or daily sums. Components: ingest, " +
    "profiles, lookup, flags, management_api, dashboard, destinations; latency:<source> " +
    "(ingest, lookup, event_to_profile, delivery) holds the traffic-based latency windows.",
  inputSchema: obj({
    component: S.str,
    region: S.str,
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    bucket: { type: "string", enum: ["5m", "1h", "1d"] },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["component", "region", "from", "to", "bucket"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    return mgmt(c, `/status/probes?${q}`);
  },
};
