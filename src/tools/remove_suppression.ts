import { enc, mgmt, obj, orgOf, orgQuery, put, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: suppression lists (AJ-27). */
export const tool: Tool = {
  name: "remove_suppression",
  access: "write",
  toolset: "audiences",
  op: "PUT /suppressions/{channel}",
  preview: (a) =>
    `Take ${Array.isArray(a.subjects) ? a.subjects.length : 0} contacts off the ${String(a.channel)} suppression list. They can be messaged on that channel again.`,
  description:
    "Take up to 1,000 contacts off a channel's suppression list. A subject is email:<address>, a bare address, " +
    "hashed_email:<sha256>, phone:<E.164>, hashed_phone:<sha256> or a subject key. Answers removed. " +
    "A contact a connector reports again (a new hard bounce) is added again.",
  inputSchema: obj(
    {
      orgId: S.org,
      channel: { type: "string", enum: ["email", "sms", "push", "chat", "in_app", "ads", "all"] },
      subjects: { ...strs, minItems: 1, maxItems: 1000 },
    },
    ["channel", "subjects"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/suppressions/${enc(str(a, "channel"))}?${orgQuery(orgOf(a, c))}`,
      put({ remove: a.subjects }),
    ),
};
