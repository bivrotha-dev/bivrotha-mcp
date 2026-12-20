import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent (CS-90, docs/consent/dsr-retention-audit.md "One person's record"). */
export const tool: Tool = {
  name: "consent_timeline",
  access: "read",
  toolset: "people",
  op: "GET /consent/subject/timeline",
  idempotent: true,
  description:
    "The signed timeline of one person (GET /consent/subject/timeline; needs audit.read and data.read, and each call is audited as consent.timeline_export with the person by hash): receipts, revocations, consent changes (with audit sequence and hash), opt-outs and opt-ins, policy changes, rights requests, exports and disclosures to destinations, in one stable order. Each page carries a digest and an evidence-key signature to check offline against /.well-known/bivrotha-evidence-keys.json, and the digest of the page before it. Page with limit (max 500) and the returned nextCursor.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description: "The id events carry; account:<id> for an account id",
      },
      since: { type: "string", description: "Only entries at or after this time (ISO 8601)" },
      until: { type: "string", description: "Only entries at or before this time (ISO 8601)" },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 500,
        description: "Entries per page (default 100)",
      },
      cursor: { type: "string", description: "nextCursor of the page before" },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/subject/timeline?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        ...(typeof a.since === "string" && a.since ? { since: a.since } : {}),
        ...(typeof a.until === "string" && a.until ? { until: a.until } : {}),
        ...(typeof a.limit === "number" ? { limit: String(a.limit) } : {}),
        ...(typeof a.cursor === "string" && a.cursor ? { cursor: a.cursor } : {}),
      })}`,
    ),
};
