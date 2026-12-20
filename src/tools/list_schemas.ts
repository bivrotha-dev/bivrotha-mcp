import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "list_schemas",
  access: "read",
  toolset: "events",
  op: "GET /schemas",
  description:
    "List event schemas in the registry, or fetch one by event name. With propertyId the " +
    "property's own schemas are listed beside the org-wide ones, and a single schema is the one " +
    "in force for it (its own, else the org's). eventName lists every active major version of " +
    "one event with pinned24h, the events of the last 24 hours that named it. Each row has " +
    "custom (the name counts toward the plan's custom-schema limit: a name outside the standard " +
    "vocabulary) and deprecated (the event's deprecation; status deprecated). usage true answers " +
    "{ schemas, customSchemas: { used, limit } }, the org's use of the limit.",
  inputSchema: obj({
    orgId: S.org,
    event: S.str,
    eventName: S.str,
    propertyId: S.property,
    usage: { type: "boolean", description: "Also answer customSchemas { used, limit }" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas?${orgQuery(orgOf(a, c), {
        event: opt(a, "event"),
        eventName: opt(a, "eventName"),
        propertyId: opt(a, "propertyId"),
        usage: a.usage === true ? "true" : undefined,
      })}`,
    ),
};
