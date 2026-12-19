import { edge, obj, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "alias_identity",
  access: "sensitive",
  toolset: "people",
  op: "POST /v1/alias",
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
  run: async (a, c) => {
    const r = await edge(
      c,
      "/v1/alias",
      post({ anonymousId: str(a, "anonymousId"), accountId: str(a, "accountId") }),
    );
    // A dry run: the edge computed what the alias would do and merged nothing (DX-74).
    return c.dryRun ? { dryRun: true, wouldHappen: r } : r;
  },
};
