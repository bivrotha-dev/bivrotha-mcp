import { mgmt, obj, opt, orgOf, orgQuery, put, S } from "./_lib.js";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.js";

/** Group: privacy (docs/consent/dsr-retention-audit.md). */
export const tool: Tool = {
  name: "retention_preview",
  access: "read",
  toolset: "config",
  output: OUT.retention_preview,
  description:
    "Dry run of an event retention policy (PUT /retention?dryRun=1): how many stored events it would delete on the next hourly run that no other policy already deletes (wouldDelete.events, oldestOccurredAt, byEventName) and how many are already due (alreadyOverdue). Writes nothing. Scope by eventName, purpose, propertyId and region (the visitor's location: EU, EEA, UK, a country or a subdivision); give at least one. days above the answer's maxDays is refused.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      purpose: { type: "string", description: "A consent purpose, e.g. analytics" },
      propertyId: S.property,
      region: {
        type: "string",
        description: "EU, EEA, UK, a country (DE) or a subdivision (CA-QC)",
      },
      days: { type: "integer", minimum: 1, description: "Keep matching events this many days" },
    },
    ["days"],
  ),
  async run(a, c) {
    const org = orgOf(a, c);
    // Only a server that reports maxDays knows dryRun; an older one would store the policy.
    const live = (await mgmt(c, `/retention?${orgQuery(org)}`)) as { maxDays?: number } | null;
    if (!live?.maxDays) throw new Error("this server has no retention dry run; nothing was sent");
    const policy = {
      eventName: opt(a, "eventName") ?? null,
      purpose: opt(a, "purpose") ?? null,
      propertyId: opt(a, "propertyId") ?? null,
      region: opt(a, "region") ?? null,
      days: a.days,
    };
    const r = (await mgmt(c, "/retention?dryRun=1", put({ orgId: org, policy }))) as object | null;
    return { ...r, maxDays: live.maxDays };
  },
};
