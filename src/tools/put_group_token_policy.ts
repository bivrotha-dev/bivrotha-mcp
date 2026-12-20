import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "put_group_token_policy",
  access: "write",
  toolset: "keys",
  op: "PUT /group-tokens/policy",
  preview: (a) =>
    a.revokedBefore
      ? `revoke every group token issued before ${String(a.revokedBefore)}`
      : `set the group token policy (enabled ${String(a.enabled)})`,
  description:
    "Replace the organisation's group token policy (PUT /group-tokens/policy; org.manage). Everything is closed by default: enabled false, no traits, counts under minCount (default 10) banded, ttl ceiling 3600 s. revokedBefore set to now revokes every outstanding group token at once (every edge within 60 seconds); null clears it; omit to keep it. List the full policy: fields you leave out go back to their defaults.",
  inputSchema: obj(
    {
      orgId: S.org,
      enabled: { type: "boolean" },
      groupTraits: { type: "array", items: { type: "string" } },
      relationshipFields: { type: "array", items: { type: "string" } },
      relationshipTraits: { type: "array", items: { type: "string" } },
      analyticsAttrs: { type: "array", items: { type: "string" } },
      minCount: { type: "integer", minimum: 1, maximum: 1000 },
      maxTtlSeconds: { type: "integer", minimum: 60, maximum: 86400 },
      revokedBefore: { type: ["string", "null"], description: "RFC 3339 time, or null" },
    },
    ["enabled"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/group-tokens/policy?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
