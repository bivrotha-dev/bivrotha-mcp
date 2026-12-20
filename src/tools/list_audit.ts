import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: security. */
export const tool: Tool = {
  name: "list_audit",
  access: "read",
  toolset: "config",
  op: "GET /audit",
  description:
    "The org's audit log, oldest first (GET /audit). log=admin (default) lists changes made in the app or API; " +
    "log=data lists what the engine did with personal data: every profile read, lookup, preference write and " +
    "export, with the key that asked. Each entry has actorType (user, service_account, agent, key, visitor, " +
    "bivrotha_staff, system; operator and staff are read as bivrotha_staff), tokenId, ip and requestId. subject takes any subject id (email:a@b.co, account:42) and " +
    "is hashed for you: the log never keeps it. action may be a prefix ending in '.'. Page with afterSeq = " +
    "nextAfterSeq. get the action names from list_audit_actions.",
  inputSchema: obj({
    orgId: S.org,
    log: { type: "string", enum: ["admin", "data"] },
    action: S.str,
    actor: S.str,
    actorType: {
      type: "string",
      // the app's AUDIT_ACTOR_TYPES plus STAFF_ACTOR_ALIASES (operator, staff)
      enum: [
        "user",
        "service_account",
        "agent",
        "key",
        "visitor",
        "bivrotha_staff",
        "operator",
        "staff",
        "system",
      ],
    },
    tokenId: S.str,
    requestId: S.str,
    target: S.str,
    subject: S.str,
    since: { type: "string", format: "date-time" },
    until: { type: "string", format: "date-time" },
    afterSeq: { type: "integer", minimum: 0 },
    limit: { type: "integer", minimum: 1, maximum: 500 },
  }),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c), {});
    for (const k of [
      "log",
      "action",
      "actor",
      "actorType",
      "tokenId",
      "requestId",
      "target",
      "subject",
      "since",
      "until",
    ])
      if (opt(a, k)) q.set(k, opt(a, k) as string);
    for (const k of ["afterSeq", "limit"]) if (a[k] !== undefined) q.set(k, String(a[k]));
    return listPages(c, "/audit", q, false);
  },
};
