import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "review_identity",
  access: "sensitive",
  toolset: "people",
  op: "POST /identity/review",
  preview: (a) =>
    a.action === "unfreeze"
      ? `Unfreeze the profile of ${String(a.subject)}${a.cap ? ` with its own cap of ${String(a.cap)} identifiers` : ""}: it takes new ids and merges again.`
      : a.action === "split"
        ? `Reverse a merge of the profile of ${String(a.subject)}${a.mergeId !== undefined ? ` (merge ${String(a.mergeId)})` : " (the newest it survived)"}: the profiles split and their events go back.`
        : `Keep the profile of ${String(a.subject)} frozen and mark it reviewed.`,
  description:
    "Review one frozen profile (POST /identity/review, EV-80). action unfreeze lifts the freeze and gives the profile its own cap (cap, 2 to 1000 and at most what the plan allows; default twice its keys, at least 100; a cap below the keys it holds is refused); split reverses mergeId (default the newest merge the profile survived) and unfreezes it when that brings it to its cap or under; keep leaves it frozen and marks it reviewed. A profile that is not frozen is refused (409). Find them with list_frozen_profiles. Changes the profile, is audited and logged. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: {
        type: "string",
        description: "A subject id of the frozen profile (from list_frozen_profiles)",
      },
      action: { type: "string", enum: ["unfreeze", "split", "keep"] },
      cap: { type: "integer", minimum: 2, maximum: 1000, description: "Only with unfreeze" },
      mergeId: { type: "integer", minimum: 0, description: "Only with split" },
      note: { type: "string", maxLength: 500 },
      confirm: S.confirm,
    },
    ["subject", "action"],
  ),
  run: (a, c) => {
    const note = opt(a, "note");
    return mgmt(
      c,
      `/identity/review?${orgQuery(orgOf(a, c))}`,
      post({
        subject: str(a, "subject"),
        action: str(a, "action"),
        ...(typeof a.cap === "number" ? { cap: a.cap } : {}),
        ...(typeof a.mergeId === "number" ? { mergeId: a.mergeId } : {}),
        ...(note ? { note } : {}),
      }),
    );
  },
};
