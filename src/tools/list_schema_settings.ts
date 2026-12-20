import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "list_schema_settings",
  access: "read",
  toolset: "events",
  op: "GET /schemas/settings",
  description:
    "Per event name: allowed schema changes (none, minor, major) and sensitive attributes " +
    "with the purposes allowed to keep each. Rows with source vocabulary are the default " +
    "restrictions of standard events (a seller's cost, fees and net); effective lists what is " +
    "restricted now. subjectMatter lists the fields that describe an item, not the person. With propertyId, the settings in force for that property: its own row of " +
    "an event, else the org-wide one.",
  inputSchema: obj({ orgId: S.org, event: S.str, propertyId: S.property }),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/settings?${orgQuery(orgOf(a, c), {
        event: opt(a, "event"),
        propertyId: opt(a, "propertyId"),
      })}`,
    ),
};
