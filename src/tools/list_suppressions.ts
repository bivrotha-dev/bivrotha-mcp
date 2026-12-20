import { enc, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: suppression lists (AJ-27). */
export const tool: Tool = {
  name: "list_suppressions",
  access: "read",
  toolset: "audiences",
  op: "GET /suppressions/{channel}",
  description:
    "List one channel's suppression list, newest first: the people no message on that channel may reach. " +
    "The keys are hashes (hashed_email:<sha256>, hashed_phone:<sha256>, subject:<key>), never addresses. " +
    "q finds an address or number; reason filters; follow nextCursor for more.",
  inputSchema: obj(
    {
      orgId: S.org,
      channel: { type: "string", enum: ["email", "sms", "push", "chat", "in_app", "ads", "all"] },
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
      },
      q: { type: "string", description: "An address, number or key prefix" },
      cursor: { type: "string" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
    },
    ["channel"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/suppressions/${enc(String(a.channel))}?${orgQuery(orgOf(a, c), {
        reason: opt(a, "reason"),
        q: opt(a, "q"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      })}`,
    ),
};
