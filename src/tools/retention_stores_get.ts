import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: privacy (docs/consent/retention-schedule.md). */
export const tool: Tool = {
  name: "retention_stores_get",
  access: "read",
  toolset: "config",
  op: "GET /retention/stores",
  description:
    "How long every store keeps its data (GET /retention/stores): inactive known profiles, traits, identifiers, consent receipts after the data is gone, delivery logs, debugger traces, the request log, held events, guest profiles and the fixed stores (profile changes, anonymous receipts, audit log, raw events). Each store answers defaultDays (null = kept until erased), minDays, maxDays, configurable, the org's days (null = none set) and effectiveDays (what applies). Raw events are set per event with retention policies.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/retention/stores?${orgQuery(orgOf(a, c))}`),
};
