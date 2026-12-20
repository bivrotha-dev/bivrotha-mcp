import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "list_learned_schemas",
  access: "read",
  toolset: "events",
  op: "GET /learn",
  description:
    "List the schemas learn mode inferred from delivered events and nobody has approved yet. A " +
    "draft appears after learnAfterEvents (20) events of an event name that has no schema. Each " +
    "draft has sampleCount and fields with their type, required (every observed event carried " +
    "it) and seenIn (how many did). Only names, types and counts are kept, never a value. A " +
    "draft checks nothing until approve_learned_schema; edit it with put_schema first to add an " +
    "enum or constraints (enums are never inferred). Needs the Growth plan.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, event: S.str }),
  run: (a, c) =>
    mgmt(
      c,
      `/learn?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId"), event: opt(a, "event") })}`,
    ),
};
