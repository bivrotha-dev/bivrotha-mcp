import { edge, obj, opt, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const STATES = ["observed", "corroborated", "cleared"];

/** Group: profiles (MK-102). */
export const tool: Tool = {
  name: "set_risk_flag",
  access: "sensitive",
  toolset: "people",
  op: "PUT /v1/profiles/{subject}/flags/{key}",
  edge: true,
  preview: (a) =>
    `Move the risk flag "${String(a.key)}" of ${String(a.subject)} to ${String(a.state)}: ` +
    "queues a security-purpose event. A key is inert (hidden from audiences) until it is corroborated, unless the org lists it as not inert.",
  description:
    "Move one risk flag of a person (MK-102): state observed records an entry, corroborated confirms the newest observed entry (all: true confirms every one; corroboratedByEventId names the event that confirmed it), cleared clears every entry of the key. The edge queues the matching event (risk_flag_set, risk_flag_corroborated, risk_flag_cleared) under the purpose security, which needs no consent receipt. subject is account:<id> (or a bare account id) or anon:<id>. A key is inert until corroborated unless put_risk_flag_key says inert: false. Needs the property secret and the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      subject: { type: "string", description: "account:<id>, a bare account id, or anon:<id>" },
      key: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      state: { type: "string", enum: STATES },
      corroboratedByEventId: {
        type: "string",
        description: "With corroborated: the confirming event",
      },
      all: { type: "boolean", description: "With corroborated: confirm every observed entry" },
      reason: { type: "string", description: "An enum value or internal reference, not free text" },
      confirm: S.confirm,
    },
    ["subject", "key", "state"],
  ),
  run: (a, c) => {
    const state = str(a, "state");
    if (!STATES.includes(state)) throw new Error(`state is one of ${STATES.join(", ")}`);
    const by = opt(a, "corroboratedByEventId");
    const reason = opt(a, "reason");
    const subject = encodeURIComponent(str(a, "subject"));
    const key = encodeURIComponent(str(a, "key"));
    return edge(
      c,
      `/v1/profiles/${subject}/flags/${key}`,
      put({
        state,
        ...(by ? { corroboratedByEventId: by } : {}),
        ...(a.all === true ? { all: true } : {}),
        ...(reason ? { reason } : {}),
      }),
    );
  },
};
