import { enc, mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "decide_group_proposal",
  access: "sensitive",
  toolset: "people",
  op: "POST /profiles/groups/proposals/{id}",
  preview: (a) =>
    a.action === "accept"
      ? `Accept group proposal ${String(a.proposal)}: make a group${a.groupId ? ` "${String(a.groupId)}"` : ""} of the people who share the address or payment method.`
      : `Dismiss group proposal ${String(a.proposal)}: the same people at the same value are not proposed again.`,
  description:
    "Accept or dismiss one proposal from list_group_proposals. accept makes an ordinary group of the " +
    "proposal's kind (groupId, else <kind>:<12 characters of the id>) with the members that still " +
    "allow personalization; dismiss keeps it as a memory so it is not proposed again. Answers " +
    "{id, status, groupId}. Needs the user's confirmation (confirmationToken). 409 proposal_decided: " +
    "it was decided the other way; proposal_stale: fewer than two members still allow personalization.",
  inputSchema: obj(
    {
      orgId: S.org,
      proposal: { type: "string", format: "uuid", description: "The proposal id" },
      action: { type: "string", enum: ["accept", "dismiss"] },
      groupId: {
        type: "string",
        maxLength: 256,
        description: "accept only: the group to make or add the members to",
      },
      confirm: S.confirm,
    },
    ["proposal", "action"],
  ),
  run: (a, c) => {
    const groupId = opt(a, "groupId");
    return mgmt(
      c,
      `/profiles/groups/proposals/${enc(str(a, "proposal"))}?${orgQuery(orgOf(a, c))}`,
      post({ action: str(a, "action"), ...(groupId ? { groupId } : {}) }),
    );
  },
};
