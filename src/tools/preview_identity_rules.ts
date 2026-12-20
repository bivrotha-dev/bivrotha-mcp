import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const METHODS = [
  "network_handoff",
  "contact_token",
  "account_id",
  "external_id",
  "tenant_contact",
  "property_id",
];

/** Group: identity. */
export const tool: Tool = {
  name: "preview_identity_rules",
  access: "read",
  toolset: "people",
  op: "POST /identity/rules/preview",
  description:
    "What identity rules would have done to the merges and refused links already stored (POST /identity/rules/preview, EV-82), before they are saved. " +
    "Give priority and limits as set_identity_rules takes them, and days (1 to 90, default 30). The answer counts the merges of the window the rules would not have made " +
    "(wouldNotMerge: the method is not in the priority, or a limit is exceeded) and the refused links they would have made (wouldMerge), with up to 20 samples of each. " +
    "Limits are checked against each profile as it stands now. Nothing is saved or changed; the active rules stay as they are.",
  inputSchema: obj(
    {
      orgId: S.org,
      priority: { type: "array", items: { enum: METHODS }, uniqueItems: true },
      limits: {
        type: "object",
        additionalProperties: { type: "integer", minimum: 1 },
        description: "Max keys of a method per profile, by method name",
      },
      days: {
        type: "integer",
        minimum: 1,
        maximum: 90,
        description: "Look back this many days (default 30)",
      },
    },
    ["priority"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/rules/preview?${orgQuery(orgOf(a, c))}`,
      post({
        priority: a.priority,
        limits: a.limits ?? {},
        ...(a.days !== undefined ? { days: a.days } : {}),
      }),
    ),
};
