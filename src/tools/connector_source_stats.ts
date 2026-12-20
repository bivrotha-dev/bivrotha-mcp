import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (IN-39). */
export const tool: Tool = {
  name: "connector_source_stats",
  access: "read",
  toolset: "config",
  op: "GET /connectors/{connector}/{sourceKey}/stats",
  description:
    "What happened to the requests of one inbound connector source over the last days (GET " +
    "/connectors/{connector}/{sourceKey}/stats): totals for accepted, ignored, bad_signature, stale_timestamp, " +
    "unmapped_type and bad_payload, the event types the source does not map, the newest example of each refusal " +
    "(for a request that passed its signature, the first 1 KB of the body; for one that did not, only header names and " +
    "the body length) and a daily series. The sender gets the same 401 for a bad signature and a stale timestamp; " +
    "only this tells them apart. Use it when a webhook seems not to arrive.",
  inputSchema: obj(
    {
      orgId: S.org,
      connector: { type: "string", description: "Connector id, for example generic" },
      sourceKey: { type: "string" },
      days: { type: "integer", minimum: 1, maximum: 90, description: "Window in days (default 7)" },
    },
    ["connector", "sourceKey"],
  ),
  run: (a, c) => {
    const days = opt(a, "days") ?? (typeof a.days === "number" ? String(a.days) : undefined);
    return mgmt(
      c,
      `/connectors/${enc(str(a, "connector"))}/${enc(str(a, "sourceKey"))}/stats?${orgQuery(orgOf(a, c))}${days ? `&days=${enc(days)}` : ""}`,
    );
  },
};
