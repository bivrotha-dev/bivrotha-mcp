import { enc, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: suppression lists (AJ-27). */
export const tool: Tool = {
  name: "add_suppression",
  access: "write",
  toolset: "audiences",
  op: "PUT /suppressions/{channel}",
  preview: (a) =>
    `Put ${Array.isArray(a.subjects) ? a.subjects.length : 0} contacts on the ${String(a.channel)} suppression list. Nothing more is delivered to them on that channel${a.channel === "all" ? "s" : ""}.`,
  description:
    "Add up to 1,000 contacts to a channel's suppression list. A subject is email:<address>, a bare address, " +
    "hashed_email:<sha256>, phone:<E.164>, hashed_phone:<sha256> or a subject key; an address or number is " +
    "hashed on arrival and never stored. Deliveries and journey sends to them are skipped (reason suppressed / " +
    "suppressed_list) and audience exports leave them out. Answers added and unchanged.",
  inputSchema: obj(
    {
      orgId: S.org,
      channel: { type: "string", enum: ["email", "sms", "push", "chat", "in_app", "ads", "all"] },
      subjects: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 1000 },
      reason: {
        type: "string",
        enum: [
          "manual",
          "hard_bounce",
          "spam_complaint",
          "unsubscribed",
          "invalid_address",
          "legal",
        ],
        description: "Default manual",
      },
      note: { type: "string", maxLength: 500 },
      expiresAt: { type: "string", description: "ISO 8601 time when they come off the list" },
    },
    ["channel", "subjects"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/suppressions/${enc(str(a, "channel"))}?${orgQuery(orgOf(a, c))}`,
      put({
        add: (a.subjects as string[]).map((subject) => ({
          subject,
          ...(typeof a.reason === "string" ? { reason: a.reason } : {}),
          ...(typeof a.note === "string" ? { note: a.note } : {}),
          ...(typeof a.expiresAt === "string" ? { expiresAt: a.expiresAt } : {}),
        })),
      }),
    ),
};
