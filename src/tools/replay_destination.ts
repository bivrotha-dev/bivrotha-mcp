import { enc, mgmt, obj, orgOf, orgQuery, post, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (sensitive: it re-sends people's events to a vendor). */
export const tool: Tool = {
  name: "replay_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/replay",
  preview: (a) =>
    a.dryRun === true
      ? `Count the events a replay to destination ${String(a.id)} would send (nothing is sent).`
      : `Re-send past events to destination ${String(a.id)}${Array.isArray(a.status) ? ` (those with status ${a.status.join(", ")})` : ""}.`,
  description:
    "Re-send past events to one destination. Give from and to (at most 31 days) or eventIds; status (failed, retry, skipped_consent, filtered, disabled) re-sends only what the delivery log says ended that way; events and subject narrow it. " +
    "Consent is checked again at send time; the receiver sees the original event id and X-Bivrotha-Replay-Id. An event whose attributes are no longer kept (30 days) is settled filtered, reason payload_expired. " +
    "dryRun true only counts and samples (no confirmation sent, nothing written). Answers {replayId, enqueued}; read progress with get_destination_job. Needs the user's confirmation (confirmationToken) unless dryRun.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      from: { type: "string", description: "Window start (RFC 3339)" },
      to: { type: "string", description: "Window end (RFC 3339), at most 31 days after from" },
      status: { ...strs, description: "failed, retry, skipped_consent, filtered, disabled" },
      eventIds: { ...strs, description: "Up to 1000 event ids (the window is then optional)" },
      events: { ...strs, description: "Event names (a trailing * is a prefix), up to 50" },
      subject: { type: "string", description: "Only this person's events" },
      includeQuiet: { type: "boolean" },
      dryRun: { type: "boolean", description: "Count and sample only" },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/replay?${orgQuery(orgOf(a, c))}`,
      post(
        Object.fromEntries(
          ["from", "to", "status", "eventIds", "events", "subject", "includeQuiet", "dryRun"]
            .filter((k) => a[k] !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    ),
};
