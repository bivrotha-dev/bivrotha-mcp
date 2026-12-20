import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: config as code (OP-29). */
export const tool: Tool = {
  name: "list_approvals",
  access: "read",
  toolset: "config",
  op: "GET /config/approvals",
  description:
    "Config approval requests, newest first (GET /config/approvals). Each says its status " +
    "(pending, approved, rejected, applied, cancelled or expired), when it expires (expiresAt: a " +
    "pending or approved request past it reads as expired), approvals so far of requiredApprovals " +
    "(the policy rules ask for several approvers per kind) with each decision, and for an " +
    "emergency write (x-config-emergency) emergency: true, its reason, reviewDueAt and, once " +
    "another approver closed it, reviewedBy. status=pending is the approver's inbox; " +
    "status=applied lists emergency writes waiting for a review. Changes nothing; deciding is " +
    "done in the dashboard or with `bivrotha approval approve|reject|review <id>`.",
  inputSchema: obj({
    orgId: S.org,
    status: {
      enum: ["pending", "approved", "rejected", "applied", "cancelled", "expired"],
      description: "Only requests in this status",
    },
    digest: {
      type: "string",
      description: "Only the requests for this plan digest (64 hex digits)",
    },
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) =>
    listPages(
      c,
      "/config/approvals",
      orgQuery(orgOf(a, c), {
        status: opt(a, "status"),
        digest: opt(a, "digest"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
