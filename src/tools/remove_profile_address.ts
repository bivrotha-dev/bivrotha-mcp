import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles: a person's addresses (AJ-48). */
export const tool: Tool = {
  name: "remove_profile_address",
  access: "write",
  toolset: "people",
  destructive: true,
  op: "DELETE /profiles/{id}/addresses/{kind}/{network}",
  description:
    "Remove a person's address of one kind on one network (DELETE /profiles/{id}/addresses/{kind}/{network}). " +
    "No destination can message them there until one is set again. 404 when the person has none.",
  inputSchema: obj(
    {
      orgId: S.org,
      profileId: S.uuid,
      kind: { enum: ["chat_handle"] },
      network: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
    },
    ["profileId", "kind", "network"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/${enc(str(a, "profileId"))}/addresses/${enc(str(a, "kind"))}/${enc(str(a, "network"))}?${orgQuery(orgOf(a, c))}`,
      { method: "DELETE" },
    ),
};
