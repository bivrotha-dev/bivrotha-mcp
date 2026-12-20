import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (MK-110). */
export const tool: Tool = {
  name: "put_identity_relation",
  access: "sensitive",
  toolset: "people",
  op: "PUT /identity/relations",
  idempotent: true,
  preview: (a) =>
    `Relate ${String(a.subjectA)} and ${String(a.subjectB)} as ${String(a.kind)}: ` +
    "profiles holding one of them are refused every merge with a profile holding the other (kinds same_household, same_payment, same_device, same_address).",
  description:
    "Relate two people so their profiles never merge (MK-110). subjectA and subjectB are account ids, anonymous ids or ext:<namespace>:<id> ids, never an email address; kind is a lower-case word (same_household, same_payment, same_device and same_address stop merges, any other kind is recorded and counted only). Symmetric; a repeat answers created: false. 409 same_profile when both ids are already one profile, 409 relation_limit at 500 per person. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      subjectA: { type: "string", minLength: 1, maxLength: 512 },
      subjectB: { type: "string", minLength: 1, maxLength: 512 },
      kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      confirm: S.confirm,
    },
    ["subjectA", "subjectB", "kind"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/relations?${orgQuery(orgOf(a, c))}`,
      put({ subjectA: str(a, "subjectA"), subjectB: str(a, "subjectB"), kind: str(a, "kind") }),
    ),
};
