import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles: a person's push devices (IN-31). */
export const tool: Tool = {
  name: "list_push_tokens",
  access: "read",
  toolset: "people",
  op: "GET /profiles/{id}/push-tokens",
  description:
    "The push devices of a person (GET /profiles/{id}/push-tokens): for each device its provider " +
    "(apns, fcm or relay), deviceId, platform, appId, state (subscribed, unsubscribed or invalid), " +
    "invalidReason and refreshedAt. The token value is masked to its last 6 characters. A person with " +
    "no subscribed device is skipped by a journey's push step with the reason no_push_token. `profileId` " +
    "is the profile id (a UUID).",
  inputSchema: obj({ orgId: S.org, profileId: S.uuid }, ["profileId"]),
  run: (a, c) =>
    mgmt(c, `/profiles/${enc(str(a, "profileId"))}/push-tokens?${orgQuery(orgOf(a, c))}`),
};
