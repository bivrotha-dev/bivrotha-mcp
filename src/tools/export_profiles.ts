import { list, mgmt, obj, opt, orgOf, orgQuery, S, strs } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations (PF-110, PF-109). */
export const tool: Tool = {
  name: "export_profiles",
  access: "read",
  toolset: "config",
  op: "GET /profiles/export",
  description:
    "One page of the profile export (GET /profiles/export): up to 200 consent-gated profile documents, with `next` (pass it back as cursor, with the same filters) and `asOf`. " +
    "By default every profile is listed once, by subject. With updatedAfter (RFC 3339) only profiles that changed since then are listed, oldest change first; a profile that changes during the walk is listed again, never skipped, and an erased one is {profileId, deleted: true, deletedAt}. " +
    "Store the `asOf` of a finished walk and pass it as the next run's updatedAfter. audience limits the walk to one audience's members. " +
    "source first_party leaves values from the network out. Narrow the sections with include. Needs data.export. Use one call per page; for a whole walk use the CLI (bivrotha profile export) or the ndjson stream.",
  inputSchema: obj({
    orgId: S.org,
    updatedAfter: { type: "string", description: "RFC 3339: only profiles changed after this" },
    audience: { ...S.uuid, description: "Only the members of this audience" },
    cursor: { type: "string", description: "The `next` of the previous page" },
    limit: {
      type: "integer",
      minimum: 1,
      maximum: 200,
      description: "Documents in the page (default 100)",
    },
    include: {
      ...strs,
      description:
        "Sections of each document (traits, aspects, preferences, interests, segments, predictions, computed, state, consent, activity, identities, flags, groups); default all",
    },
    purpose: S.str,
    source: {
      type: "string",
      enum: ["first_party", "all"],
      description: "first_party: no network values",
    },
    property: S.property,
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/export?${orgQuery(orgOf(a, c), {
        updatedAfter: opt(a, "updatedAfter"),
        audience: opt(a, "audience"),
        cursor: opt(a, "cursor"),
        limit: num(a, "limit"),
        include: list(a, "include"),
        purpose: opt(a, "purpose"),
        source: opt(a, "source"),
        property: opt(a, "property"),
      })}`,
    ),
};
