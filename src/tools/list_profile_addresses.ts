import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles: a person's addresses (AJ-48). */
export const tool: Tool = {
  name: "list_profile_addresses",
  access: "read",
  toolset: "people",
  op: "GET /profiles/{id}/addresses",
  description:
    "The addresses of a person (GET /profiles/{id}/addresses): where a destination that messages the " +
    "person directly reaches them, for each its kind (chat_handle), network and the last 4 characters " +
    "of the id (never the id). A destination gets an address only when its driver declares the need. " +
    "A person with no handle on a network is skipped by chat.telegram and chat.discord_dm with the " +
    "reason no_chat_handle. `profileId` is the profile id (a UUID).",
  inputSchema: obj({ orgId: S.org, profileId: S.uuid }, ["profileId"]),
  run: (a, c) =>
    mgmt(c, `/profiles/${enc(str(a, "profileId"))}/addresses?${orgQuery(orgOf(a, c))}`),
};
