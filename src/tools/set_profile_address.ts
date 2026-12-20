import { enc, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles: a person's addresses (AJ-48). */
export const tool: Tool = {
  name: "set_profile_address",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/{id}/addresses",
  idempotent: true,
  description:
    "Set a person's handle on one chat network (PUT /profiles/{id}/addresses), replacing the one they " +
    "had there: kind chat_handle, network (telegram or your own name) and id (the person's " +
    "user id, chat id or @username on it). The id is sealed and released only to a destination whose " +
    "driver declares it needs a chat handle (chat.telegram, the other chat destinations, webhook.notify). 404 when " +
    "the profile does not exist.",
  inputSchema: obj(
    {
      orgId: S.org,
      profileId: S.uuid,
      kind: { enum: ["chat_handle"] },
      network: {
        type: "string",
        pattern: "^[a-z][a-z0-9_]{0,31}$",
        description: "Lower-case letters, digits and _; one handle per person and network",
      },
      id: { type: "string", minLength: 1, maxLength: 256 },
    },
    ["profileId", "kind", "network", "id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/${enc(str(a, "profileId"))}/addresses?${orgQuery(orgOf(a, c))}`,
      put({ kind: str(a, "kind"), network: str(a, "network"), id: str(a, "id") }),
    ),
};
