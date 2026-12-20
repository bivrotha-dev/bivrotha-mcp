import { fixFor, hintFor } from "./_rules.ts";

/** One event's fate as GET /v1/events/{id} returns it (the fields explainFate reads). */
export interface Fate {
  id: string;
  status: string;
  reason?: string;
  detail?: string[];
  eventName?: string;
  source?: string;
  lane?: string;
  late?: boolean;
  purposes?: { claimed?: string[]; kept?: string[]; dropped?: string[]; reason?: string };
  warnings?: { path: string; rule: string; message?: string }[];
  receivedAt?: string;
  processedAt?: string;
  storedAt?: string;
  duplicateOf?: string;
}

/** What each consent code of `consent:<code>` means and what to do about it. */
export const CONSENT_HINTS: Record<string, string> = {
  no_consent_signal:
    "The engine has no stored consent for this subject, so it dropped every purpose but security. Record consent with PUT /v1/consent/{subject} or a CMP receipt, then send the event again.",
  withdrawn: "The subject withdrew consent for the purposes the event asked for.",
  receipt_failed: "The consent receipt could not be verified; check the CMP receipt signature.",
  notice_version_changed:
    "A material notice replaced the one the subject consented under (its grace days are over); ask for consent again.",
  not_granted: "The subject never granted the purposes the event asked for.",
  denied: "The subject explicitly denied the purposes the event asked for.",
  member_policy: "Your organisation's member policy forbids these purposes for this subject.",
  gpc: "The visitor sent a Global Privacy Control signal, which counts as an opt-out of sale and sharing.",
  erased:
    "The subject was erased; events for an erased subject are dropped until a new verified consent.",
};

const list = (v: string[] | undefined) => (v?.length ? v.join(", ") : "none");

/** A plain sentence for what happened to an event and what to do next, read from the fate's own fields. */
export function explainFate(f: Fate): { why: string; next: string } {
  const code = (f.reason ?? "").replace(/^[a-z]+:/, "");
  const prefix = (f.reason ?? "").split(":")[0];
  const p = f.purposes;
  switch (f.status) {
    case "stored":
      return {
        why:
          `Stored${f.storedAt ? ` at ${f.storedAt}` : ""}${f.source ? `, sent by source ${f.source}` : ""}. ` +
          `Purposes claimed: ${list(p?.claimed)}; kept: ${list(p?.kept)}; dropped: ${list(p?.dropped)}.` +
          (f.late ? " It arrived more than an hour after it happened." : ""),
        next: "Profiles and analytics update asynchronously; read the profile back with lookup_profile.",
      };
    case "processed": {
      if (f.reason === "duplicate")
        return {
          why: `The engine had already handled an event with this id (${f.duplicateOf ?? f.id}); nothing was stored again.`,
          next: "Send a new eventId if this is a different event.",
        };
      return {
        why: "The engine consumed the event but did not store it; the receipt predates the recorded reason.",
        next: "Send it again and read its fate to see the reason.",
      };
    }
    case "dropped": {
      if (f.reason === "tombstoned")
        return {
          why: "The subject was erased, so the engine dropped the event and kept nothing.",
          next: fixFor("tombstoned") ?? CONSENT_HINTS.erased ?? "",
        };
      // a reason with its own hint (not a consent code) is explained by that hint
      if (f.reason && hintFor(f.reason))
        return {
          why: `The engine consumed the event and dropped it before storage: ${f.reason}.`,
          next: hintFor(f.reason) ?? "",
        };
      return {
        why: `The engine consumed the event but stored nothing: consent dropped every purpose (${code}). Claimed: ${list(p?.claimed)}.`,
        next: fixFor(`consent:${code}`) ?? `The policy code is ${code}; see the consent settings.`,
      };
    }
    case "quarantined":
      return {
        why: `Held, not processed: ${f.reason ?? "quarantined"}${f.detail?.length ? ` (${f.detail.join("; ")})` : ""}.`,
        next:
          prefix === "schema"
            ? (fixFor(`schema:${code}`) ?? `Fix the event for the schema rule ${code}.`)
            : prefix === "policy"
              ? `The property's event policy held it (${code}); change the policy with set_event_policy or fix the event.`
              : `The edge held it as bot traffic (${code}); a real visitor should not be sending this.`,
      };
    case "failed":
      return {
        why: `The engine failed to process the event after every retry${f.detail?.length ? `: ${f.detail.join("; ")}` : ""}.`,
        next: "Run doctor, then ask for the event to be replayed from the dead letters.",
      };
    case "queued":
      return {
        why: "The engine has not consumed the event yet.",
        next: "Retry in a few seconds; if it stays queued, run doctor to check the engine.",
      };
    case "test":
      return {
        why: "A test event: kept for the debugger, never in profiles, audiences, billing or the network.",
        next: "Send it without the test flag to go live.",
      };
    case "anonymous":
      return {
        why: `Consent lane: counted in aggregates, never stored or profiled (${f.reason ?? "no reason recorded"}).`,
        next:
          fixFor(f.reason ?? "") ??
          "Record the subject's consent, or send the event with a subject that has granted it.",
      };
    default:
      return { why: `Status ${f.status}.`, next: "" };
  }
}
