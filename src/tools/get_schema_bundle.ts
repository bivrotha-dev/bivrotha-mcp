import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas (EV-64). */
export const tool: Tool = {
  name: "get_schema_bundle",
  access: "read",
  toolset: "events",
  op: "GET /schemas/bundle",
  description:
    "The effective tracking plan as one JSON Schema 2020-12 document: every active event schema " +
    "(the property's own, else the org's, else the standard vocabulary) under $defs, each with " +
    "x-bv-source and x-bv-version, the trait plan under x-bv-traits and an x-bv-etag that changes " +
    "when a schema does. format registry answers the same set as field lists. Use it to type or " +
    "check the events your code sends; `bivrotha generate --api` writes typed helpers from it.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    format: { enum: ["jsonschema", "registry"], description: "jsonschema (default) or registry" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/bundle?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        format: opt(a, "format"),
      })}`,
    ),
};
