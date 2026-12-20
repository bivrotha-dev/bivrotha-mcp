import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

interface Change {
  op?: string;
  kind: string;
  name?: string;
  fields?: Record<string, unknown>;
}

/** Whether a change touches a sensitive kind (`destinations`) or one of its fields (`destinations.secret`); returns what matched. */
function sensitiveMatch(sensitive: string[], ch: Change): string | undefined {
  if (sensitive.includes(ch.kind)) return ch.kind;
  return Object.keys(ch.fields ?? {})
    .map((f) => `${ch.kind}.${f}`)
    .find((k) => sensitive.includes(k));
}

/** Group: config as code (DX-75). */
export const tool: Tool = {
  name: "config_plan",
  access: "read",
  toolset: "config",
  output: OUT.config_plan,
  description:
    "Before changing config: the resources a config file manages (GET /config/state), the org's " +
    "approval policy (GET /config/policy) and the approvals still pending (GET " +
    "/config/approvals?status=pending). With changes ([{op, kind, name, fields}]) it also lists " +
    "which of them touch a sensitive kind or kind.field of the policy and would need a second " +
    "member's approval (needsApproval). Changes nothing; the write tools file the approval.",
  inputSchema: obj({
    orgId: S.org,
    changes: {
      type: "array",
      items: obj(
        {
          op: { enum: ["create", "update", "delete"] },
          kind: { type: "string" },
          name: { type: "string" },
          fields: { type: "object" },
        },
        ["kind"],
      ),
    },
  }),
  run: async (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const pending = orgQuery(orgOf(a, c), { status: "pending" });
    const [managed, policy, approvals] = (await Promise.all([
      mgmt(c, `/config/state?${q}`),
      mgmt(c, `/config/policy?${q}`),
      mgmt(c, `/config/approvals?${pending}`),
    ])) as [
      unknown[],
      { requireApproval?: boolean; sensitiveKinds?: string[] },
      unknown[] | { items?: unknown[] },
    ];
    const sensitive = policy.sensitiveKinds ?? [];
    const changes = Array.isArray(a.changes) ? (a.changes as Change[]) : [];
    return {
      managed,
      policy,
      pendingApprovals: Array.isArray(approvals) ? approvals : (approvals.items ?? []),
      needsApproval: policy.requireApproval
        ? changes.flatMap((ch) => {
            const field = sensitiveMatch(sensitive, ch);
            const op = ch.op ?? "update";
            return field ? [{ op, kind: ch.kind, name: ch.name ?? "", field }] : [];
          })
        : [],
    };
  },
};
