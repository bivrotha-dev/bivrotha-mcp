import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-102). */
export const tool: Tool = {
  name: "put_risk_flag_key",
  access: "sensitive",
  toolset: "people",
  op: "PUT /profiles/flag-keys",
  idempotent: true,
  preview: (a) =>
    `Declare risk flag key "${String(a.key)}"` +
    (a.inert === false
      ? ": its first signal counts in audiences without corroboration."
      : ": observed entries stay hidden from audiences until corroborated."),
  description:
    "Declare or change a risk flag key (MK-102). inert (default true) keeps observed entries of the key out of audiences, journeys and predictions until a risk_flag_corroborated event confirms one; send inert false when the first signal is enough. At most 200 keys. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      key: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      inert: { type: "boolean" },
      description: { type: "string", maxLength: 500 },
      confirm: S.confirm,
    },
    ["key"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/flag-keys?${orgQuery(orgOf(a, c))}`,
      put({
        key: str(a, "key"),
        inert: a.inert !== false,
        ...(opt(a, "description") !== undefined ? { description: opt(a, "description") } : {}),
      }),
    ),
};
