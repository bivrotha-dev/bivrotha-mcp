import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "put_group",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/groups",
  destructive: true,
  idempotent: true,
  sensitiveWhen: (a) => ["members", "addMembers", "removeMembers"].some((k) => Array.isArray(a[k])),
  preview: (a) => {
    const n = (k: string) => (Array.isArray(a[k]) ? (a[k] as unknown[]).length : 0);
    return Array.isArray(a.members)
      ? `Replace the members of group "${String(a.group)}" with ${n("members")} subject(s).`
      : `Add ${n("addMembers")} and remove ${n("removeMembers")} member(s) of group "${String(a.group)}".`;
  },
  description:
    "Create or update a group profile: traits merge into the stored ones (the reserved trait network: false keeps every event that names the group out of the network, forward-only; any other type of network is refused); members replaces the whole member list (destructive), addMembers/removeMembers change it (up to 5000 each). Member changes need the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      group: S.str,
      kind: {
        type: "string",
        description:
          "e.g. account, team, household. Omit it to keep the group's kind; an id written kind:id gives its prefix, and a different kind is refused (kind_mismatch).",
      },
      parent: {
        type: ["string", "null"],
        minLength: 1,
        maxLength: 256,
        description:
          "The group this one sits under (a group id; it need not exist yet), or null to remove it; omit to keep it. A loop is refused (parent_cycle) and so is a chain of more than 5 ancestors (parent_depth).",
      },
      traits: { type: "object" },
      observedAt: {
        type: "string",
        format: "date-time",
        description:
          "When the traits were true (default now): a trait whose stored time is newer is not written and is named in skipped.",
      },
      source: {
        type: "string",
        minLength: 1,
        maxLength: 64,
        description: "Who wrote the traits (default api); kept in group_trait_history.",
      },
      members: {
        type: "array",
        items: obj({ subject: S.str, role: S.str }, ["subject"]),
        maxItems: 10000,
      },
      addMembers: {
        type: "array",
        items: obj({ subject: S.str, role: S.str }, ["subject"]),
        maxItems: 5000,
      },
      removeMembers: {
        type: "array",
        items: obj({ subject: S.str, role: S.str }, ["subject"]),
        maxItems: 5000,
      },
      confirm: S.confirm,
    },
    ["group"],
  ),
  run: (a, c) => {
    const { orgId: _o, group: _g, confirm: _c, ...body } = a;
    return mgmt(
      c,
      `/profiles/groups?${orgQuery(orgOf(a, c), { group: str(a, "group") })}`,
      put(body),
    );
  },
};
