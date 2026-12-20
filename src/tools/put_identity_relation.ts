import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (MK-110). */
export const tool: Tool = {
  name: "put_identity_relation",
  access: "sensitive",
  toolset: "people",
  op: "PUT /identity/relations",
  idempotent: true,
  preview: (a) =>
    `Relate ${String(a.a)} and ${String(a.b)} as ${String(a.kind)}: ` +
    "profiles holding one of them are refused every merge with a profile holding the other (kinds in the identity rules' neverMergeKinds, by default same_household, same_payment, same_device, same_address).",
  description:
    "Relate two people so their profiles never merge (MK-110). a and b are account ids, anonymous ids or ext:<namespace>:<id> ids, never an email address; kind is a lower-case word (the kinds in the identity rules' neverMergeKinds, by default same_household, same_payment, same_device and same_address, stop merges; any other kind is recorded and counted only). source names the flow that recorded it; expiresAt (a future RFC 3339 time) ends it. Symmetric; a repeat answers created: false and refreshes source and expiresAt. 409 same_profile when both ids are already one profile (or one person), 409 relation_limit at 500 per person. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      a: { type: "string", minLength: 1, maxLength: 512 },
      b: { type: "string", minLength: 1, maxLength: 512 },
      kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      source: { type: "string", maxLength: 128, description: "The flow that recorded it" },
      expiresAt: { type: "string", format: "date-time", description: "When it ends (future)" },
      confirm: S.confirm,
    },
    ["a", "b", "kind"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/relations?${orgQuery(orgOf(a, c))}`,
      put({
        a: str(a, "a"),
        b: str(a, "b"),
        kind: str(a, "kind"),
        ...(opt(a, "source") ? { source: opt(a, "source") } : {}),
        ...(opt(a, "expiresAt") ? { expiresAt: opt(a, "expiresAt") } : {}),
      }),
    ),
};
