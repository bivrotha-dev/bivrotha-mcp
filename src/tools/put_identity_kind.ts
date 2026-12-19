import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "put_identity_kind",
  access: "sensitive",
  toolset: "people",
  op: "PUT /identity/kinds",
  idempotent: true,
  preview: (a) =>
    `Declare identifier kind "${String(a.name)}"` +
    (a.mayMerge
      ? ": profiles holding the same id may merge once the identity rules list external_id."
      : "."),
  description:
    "Declare or change one of the org's own identifier kinds (MK-56), such as member_id or chat_id. mayMerge (default false) lets two profiles holding the same id merge; verifiedOnly (default true) keeps unverified values from merging; limitPerProfile caps ids per profile; normalize is exact, lower or digits. Applies to later events only. Never declare an email address or phone number as a kind: values are stored readable. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      label: S.str,
      mayMerge: { type: "boolean" },
      verifiedOnly: { type: "boolean" },
      limitPerProfile: { type: ["integer", "null"], minimum: 1 },
      normalize: { enum: ["exact", "lower", "digits"] },
      confirm: S.confirm,
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/kinds?${orgQuery(orgOf(a, c))}`,
      put({
        name: str(a, "name"),
        ...(opt(a, "label") !== undefined ? { label: opt(a, "label") } : {}),
        mayMerge: a.mayMerge === true,
        verifiedOnly: a.verifiedOnly !== false,
        limitPerProfile: a.limitPerProfile ?? null,
        normalize: opt(a, "normalize") ?? "exact",
      }),
    ),
};
