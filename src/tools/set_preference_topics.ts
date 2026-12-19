import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (MK-89). */
export const tool: Tool = {
  name: "set_preference_topics",
  access: "write",
  toolset: "people",
  op: "PUT /preferences/topics",
  idempotent: true,
  description:
    "Replace the topic registry (list the current topics first and send them all back). Each topic: key (a-z, 0-9, _), label, description, defaults {email, sms, push, in_app, chat: boolean} for someone with no stated choice, required (transactional: ignores a pause and a topic opt-out). Choose the defaults to match your consent basis; none are set for you.",
  inputSchema: obj(
    {
      orgId: S.org,
      topics: {
        type: "array",
        maxItems: 50,
        items: {
          type: "object",
          properties: {
            key: { type: "string", pattern: "^[a-z0-9_]{1,48}$" },
            label: { type: "string", maxLength: 120 },
            description: { type: "string", maxLength: 500 },
            defaults: { type: "object" },
            required: { type: "boolean" },
          },
          required: ["key", "label"],
        },
      },
    },
    ["topics"],
  ),
  run: (a, c) =>
    mgmt(c, `/preferences/topics?${orgQuery(orgOf(a, c), {})}`, put({ topics: a.topics })),
};
