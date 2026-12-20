import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "list_audit_streams",
  access: "read",
  toolset: "config",
  op: "GET /log-drains",
  description:
    "List the org's continuous audit streams (GET /log-drains, the drains of stream audit). A stream delivers every " +
    "audit entry in seq order, at least once, to an HTTPS intake (NDJSON with a chain_proof line, signed with the " +
    "drain's signingSecret, header x-bivrotha-stream-seq) or a bucket (audit/<orgId>/<first>-<last>.ndjson). Shows " +
    "lastSeq (the last entry the receiver acknowledged), enabled, failures and lastError. A stream failing for 24 " +
    "hours is switched off (disabledReason failures); PATCH enabled true switches it on. Replay with replay_audit_stream.",
  inputSchema: obj({ orgId: S.org }),
  run: async (a, c) => {
    const r = (await mgmt(c, `/log-drains?${orgQuery(orgOf(a, c))}`)) as
      | { stream?: string }[]
      | { items?: { stream?: string }[] };
    const all = Array.isArray(r) ? r : (r.items ?? []);
    return all.filter((d) => d.stream === "audit");
  },
};
