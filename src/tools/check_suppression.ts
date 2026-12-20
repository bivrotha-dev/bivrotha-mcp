import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: suppression lists (AJ-27). */
export const tool: Tool = {
  name: "check_suppression",
  access: "read",
  toolset: "audiences",
  op: "GET /suppressions/{channel}/{subject}",
  description:
    "Is a contact on a channel's suppression list (or on `all`), why, and since when. The subject is " +
    "email:<address>, a bare address, hashed_email:<sha256>, phone:<E.164>, hashed_phone:<sha256> or a subject key.",
  inputSchema: obj(
    {
      orgId: S.org,
      channel: { type: "string", enum: ["email", "sms", "push", "chat", "in_app", "ads", "all"] },
      subject: { type: "string", minLength: 1, maxLength: 256 },
    },
    ["channel", "subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/suppressions/${enc(str(a, "channel"))}/${enc(str(a, "subject"))}?${orgQuery(orgOf(a, c))}`,
    ),
};
