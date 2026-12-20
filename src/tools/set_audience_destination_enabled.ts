import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audience destinations (AJ-29). */
export const tool: Tool = {
  name: "set_audience_destination_enabled",
  access: "write",
  toolset: "audiences",
  op: "PATCH /audiences/{id}/destinations/{destId}",
  preview: (a) =>
    `${a.enabled === false ? "Pause" : "Resume"} the sending of audience ${String(a.audienceId)} through attachment ${String(a.attachmentId)}.`,
  description:
    "Pause (enabled false) or resume (true) one audience destination. A paused one queues no event and runs no " +
    "sync; resuming does not replay what it missed. Answers the attachment with its status.",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      attachmentId: S.uuid,
      enabled: { type: "boolean" },
    },
    ["audienceId", "attachmentId", "enabled"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "audienceId"))}/destinations/${enc(str(a, "attachmentId"))}?${orgQuery(orgOf(a, c))}`,
      { method: "PATCH", ...json({ enabled: a.enabled }) },
    ),
};
