import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent and erasure (docs/consent/regions-and-defaults.md, List subjects by consent state). */
export const tool: Tool = {
  name: "list_consent_subjects",
  access: "read",
  toolset: "people",
  op: "GET /consent/subjects",
  description:
    "List the people of an org by consent state (GET /consent/subjects): who holds a purpose, who denied it, " +
    "who answered nothing for it. Each row has state (granted, denied, not_granted), the purposes and scopes " +
    "granted, the scopes denied, the notice version and verified flag of the newest grant, its source and the " +
    "time of the newest answer. A person who only ever denied is listed. The re-prompt list is " +
    "purpose=advertising, state=granted, noticeVersionNot=<current notice version>. Page with cursor = " +
    "nextCursor until it is null. A read over a very large ledger can stop with list_too_slow: narrow it " +
    "with propertyId, purpose or changedSince.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    purpose: {
      type: "string",
      description:
        "A purpose in any accepted spelling, or a consent scope such as personalization_site",
    },
    state: { type: "string", enum: ["granted", "denied", "not_granted", "any"], default: "any" },
    noticeVersion: {
      type: "string",
      description: "Exactly this notice version on the newest grant",
    },
    noticeVersionNot: {
      type: "string",
      description: "Any notice version but this one on the newest grant (who must be asked again)",
    },
    verified: {
      type: "boolean",
      description: "Only people whose newest grant is / is not verified",
    },
    source: {
      type: "string",
      description: "Only people whose newest answer came from this source",
    },
    changedSince: { type: "string", format: "date-time" },
    cursor: { type: "string", description: "nextCursor of the previous page, unchanged" },
    limit: { type: "integer", minimum: 1, maximum: 500 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/subjects?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        purpose: opt(a, "purpose"),
        state: opt(a, "state"),
        noticeVersion: opt(a, "noticeVersion"),
        noticeVersionNot: opt(a, "noticeVersionNot"),
        verified: typeof a.verified === "boolean" ? String(a.verified) : undefined,
        source: opt(a, "source"),
        changedSince: opt(a, "changedSince"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      })}`,
    ),
};
