import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (PF-118). */
export const tool: Tool = {
  name: "unmerge_identity",
  access: "write",
  toolset: "people",
  op: "POST /identity/unmerge",
  // a dry run changes nothing; a real split needs the user's confirmation
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Split merge ${String(a.mergeId)} out of ${String(a.subject)}: its events and what they set move back to the profile that was merged in.`,
  description:
    "Reverse one merge of a person (POST /identity/unmerge {subject, mergeId}): the merged-in profile is restored and its events, interests, computed counters and stated preferences move back; prediction scores of both are recomputed. Take mergeId from identity_debug. " +
    "dryRun true reports what would move and changes nothing. A later event that carries both ids joins the profiles again unless the cause is fixed. For every merge in a time window use unmerge_identities. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: { ...S.str, description: "Any id of the kept person" },
      mergeId: {
        type: "integer",
        minimum: 0,
        description: "The merge to reverse, from identity_debug",
      },
      dryRun: { type: "boolean", description: "Report what would move and change nothing" },
      confirm: S.confirm,
    },
    ["subject", "mergeId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/unmerge?${orgQuery(orgOf(a, c))}`,
      post({
        subject: str(a, "subject"),
        mergeId: a.mergeId,
        ...(a.dryRun === true ? { dryRun: true } : {}),
      }),
    ),
};
