import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "approve_learned_schema",
  access: "write",
  toolset: "events",
  op: "POST /learn",
  description:
    "Approve a draft from list_learned_schemas: it becomes the event's active schema and starts " +
    "to be enforced by the property's schema mode. A name outside the standard vocabulary counts " +
    "toward the plan's custom-schema limit (402 plan_limit_reached). A draft learned on a " +
    "property becomes an org-wide schema unless keepOnProperty. reject true discards the draft " +
    "instead, so the name can be learned again.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      version: { type: "integer", minimum: 1, description: "The draft's major (default 1)" },
      propertyId: S.property,
      keepOnProperty: {
        type: "boolean",
        description: "Keep the schema on the property it was learned on",
      },
      reject: { type: "boolean", description: "Discard the draft instead of approving it" },
    },
    ["eventName"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/learn?${orgQuery(orgOf(a, c))}`,
      post({
        eventName: str(a, "eventName"),
        version: typeof a.version === "number" ? a.version : 1,
        ...(opt(a, "propertyId") ? { propertyId: opt(a, "propertyId") } : {}),
        ...(a.keepOnProperty === true ? { promoteTo: "property" } : {}),
        ...(a.reject === true ? { reject: true } : {}),
      }),
    ),
};
