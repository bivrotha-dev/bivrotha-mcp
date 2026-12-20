import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "put_schema",
  access: "write",
  toolset: "events",
  op: "PUT /schemas",
  idempotent: true,
  sensitiveWhen: (a) => a.defaultSharing === "network",
  preview: () =>
    "Register the schema with default sharing network: matching events are shared on the network.",
  description:
    "Create or replace the JSON Schema for an event name, org-wide or, with propertyId, for that " +
    "property only (its schema then replaces the org's for it). A top-level money field feeds a named " +
    "revenue stream (gmv, fees, ...; see revenue_streams) when it carries `x-bv-revenue: {stream}` " +
    "(`revenue: {stream}` in a fields list); a wrong tag answers invalid_revenue_tag. " +
    "The reserved eventName traits (or $traits) registers the trait plan: the types, enums and " +
    "constraints of the traits on identify and traits, free-form without one. " +
    "defaultSharing network needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      propertyId: S.property,
      jsonSchema: { type: "object" },
      defaultSharing: { enum: ["private", "network"] },
      interestContext: {
        enum: ["buy", "sell", "source", "none"],
        description:
          "How events of this name build interests (MK-6): buy (default), sell or source (kept apart from the person's own taste, never shared) or none (no interest signals). Omitted keeps the vocabulary's default.",
      },
      confirm: S.confirm,
    },
    ["eventName", "jsonSchema"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas?${orgQuery(orgOf(a, c))}`,
      put({
        eventName: str(a, "eventName"),
        jsonSchema: a.jsonSchema,
        ...(a.propertyId ? { propertyId: a.propertyId } : {}),
        ...(a.defaultSharing ? { defaultSharing: a.defaultSharing } : {}),
        ...(a.interestContext ? { interestContext: a.interestContext } : {}),
      }),
    ),
};
