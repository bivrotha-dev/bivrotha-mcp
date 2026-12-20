import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audience destinations (AJ-29). */
export const tool: Tool = {
  name: "audience_destination_status",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences/{id}/destinations/{destId}",
  description:
    "The sync status of an audience's destinations. With attachmentId: that one; without: every destination the " +
    "audience is attached to. status.state is pending, syncing, in_sync, degraded (a delivery failed in the last " +
    "24 hours) or disabled; initialSync says how the first send of the members went; membersSent, " +
    "membersRefusedConsent, membersSuppressed, membersFailed and membersWithoutIdentifier are 30-day counters from " +
    "the delivery log, and lastError the last failure.",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      attachmentId: { ...S.uuid, description: "The attachment's id (`id` in the list)" },
    },
    ["audienceId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "audienceId"))}/destinations${
        a.attachmentId ? `/${enc(str(a, "attachmentId"))}` : ""
      }?${orgQuery(orgOf(a, c))}`,
    ),
};
