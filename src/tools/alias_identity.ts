import { edge, obj, post, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: events. */
export const tool: Tool = {
  name: "alias_identity",
  access: "sensitive",
  edge: true,
  preview: (a) =>
    `Join anonymous id "${String(a.anonymousId)}" to account "${String(a.accountId)}": ` +
    "their profiles and events merge.",
  description:
    "Join an anonymous id to an account (ID-2) through the edge and say what happened: profileId, merged, accountWasKnown, eventsMoved. Merges profiles, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ anonymousId: S.str, accountId: S.str, confirm: S.confirm }, [
    "anonymousId",
    "accountId",
  ]),
  run: (a, c) =>
    edge(
      c,
      "/v1/alias",
      post({ anonymousId: str(a, "anonymousId"), accountId: str(a, "accountId") }),
    ),
};
