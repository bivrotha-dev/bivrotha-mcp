import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (MK-12). */
export const tool: Tool = {
  name: "set_group_preferences",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/preferences",
  idempotent: true,
  description:
    "Set one group's preferences of a subject (a store, a brand, a business account): channel_email, channel_sms, channel_push, channel_in_app, channel_chat true or false, or any custom key declared group_scoped. A channel opt-in with consent {source, note} records a group-scoped consent receipt; it is not org consent and never changes what the person agreed to for the org.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      group: { type: "string", minLength: 1, maxLength: 256, description: "The group id" },
      propertyId: S.property,
      values: { type: "object" },
      consent: {
        type: "object",
        description: "Kept with a channel opt-in",
        properties: {
          source: { type: "string", maxLength: 64 },
          note: { type: "string", maxLength: 500 },
          noticeVersion: { type: "string", maxLength: 64 },
        },
      },
    },
    ["subject", "group", "values"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        group: str(a, "group"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      put({ values: a.values, ...(a.consent ? { consent: a.consent } : {}) }),
    ),
};
