import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (IN-34). */
export const tool: Tool = {
  name: "connectors_backfill",
  access: "write",
  toolset: "config",
  op: "POST /connectors/{connector}/{sourceKey}/backfill",
  description:
    "Read an inbound connector source's history with its API token and map it like the webhooks " +
    "(POST /connectors/{connector}/{sourceKey}/backfill). Answers a job id; call get_job to follow it " +
    "(progress and result carry fetched, accepted, duplicates, skipped and rejected). Needs a " +
    "restricted read-only key: the source's stored key, or apiToken to store a new one first; a key " +
    "that can write is refused with restricted_key_required. since is at most 395 days back. " +
    "Re-running adds no duplicate events; the run counts against the plan's event quota.",
  inputSchema: obj(
    {
      orgId: S.org,
      connector: { type: "string", description: "Connector id, for example stripe" },
      sourceKey: { type: "string" },
      since: { type: "string", description: "First day to read: 2026-01-01 or RFC 3339" },
      until: { type: "string", description: "Last day; default now" },
      types: { ...strs, description: "Vendor event types to read; default every type" },
      apiToken: { type: "string", description: "Restricted read-only key to store before the run" },
    },
    ["connector", "sourceKey", "since"],
  ),
  run: (a, c) => {
    const until = opt(a, "until");
    const apiToken = opt(a, "apiToken");
    return mgmt(
      c,
      `/connectors/${enc(str(a, "connector"))}/${enc(str(a, "sourceKey"))}/backfill?${orgQuery(orgOf(a, c))}`,
      {
        method: "POST",
        body: JSON.stringify({
          since: str(a, "since"),
          ...(until ? { until } : {}),
          ...(Array.isArray(a.types) && a.types.length ? { types: a.types } : {}),
          ...(apiToken ? { apiToken } : {}),
        }),
      },
    );
  },
};
