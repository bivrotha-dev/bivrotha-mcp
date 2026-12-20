import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const METHODS = ["network_handoff", "contact_token", "account_id", "property_id"];

/** Group: identity. */
export const tool: Tool = {
  name: "set_identity_rules",
  access: "sensitive",
  toolset: "people",
  op: "PUT /identity/rules",
  idempotent: true,
  preview: (a) =>
    `Save new identity rules (priority ${JSON.stringify(a.priority)})` +
    (a.sharedDeviceWeight !== undefined
      ? `, anonymous events from a shared device count ${String(a.sharedDeviceWeight)}x.`
      : "."),
  description:
    "Save a new version of the org's identity rules: priority (which identifier methods may merge profiles, best first), " +
    "limits (max keys of a method per profile) and sharedDeviceWeight (0 to 1, default 0.5; how much an anonymous event " +
    "from a device that carried more than one account counts; 1 turns the discount off). Leaving sharedDeviceWeight out " +
    "keeps the active value. Applies to later events only. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      priority: { type: "array", items: { enum: METHODS }, uniqueItems: true },
      limits: {
        type: "object",
        propertyNames: { enum: METHODS },
        additionalProperties: { type: "integer", minimum: 1 },
      },
      sharedDeviceWeight: { type: "number", minimum: 0, maximum: 1 },
      confirm: S.confirm,
    },
    ["priority"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/rules?${orgQuery(orgOf(a, c))}`,
      put({
        priority: a.priority,
        limits: a.limits ?? {},
        ...(a.sharedDeviceWeight !== undefined ? { sharedDeviceWeight: a.sharedDeviceWeight } : {}),
      }),
    ),
};
