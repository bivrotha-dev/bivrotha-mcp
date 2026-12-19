import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (sensitive: a test send reaches the vendor, and a real subject's data may go with it). */
export const tool: Tool = {
  name: "test_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/test",
  openWorld: true,
  preview: (a) =>
    a.subject
      ? `Send the latest event of ${String(a.subject)} to destination ${String(a.id)}, if they consent to its purpose.`
      : `Send a synthetic test event to destination ${String(a.id)}.`,
  description:
    "Send one test event through a destination and log it (flagged test). Synthetic by default: the made-up subject bivrotha-test, no consent gate, and personal data in a sample's attributes is redacted (warnings name the paths). With subject, sends that person's latest stored event (of event.name when given) instead, and only if they consent to the destination's purpose: 409 consent_required (nothing sent) or 404 subject_not_found otherwise. The answer says mode (synthetic or subject) and, for a subject, consent {purpose, receiptId}. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.str,
      event: {
        type: "object",
        description:
          "Optional sample: {name, attributes}. A synthetic send uses it as the shape to validate; with subject only name is read (which of their events)",
        properties: { name: S.str, attributes: { type: "object" } },
        required: ["name"],
      },
      subject: {
        type: "string",
        description:
          "A real subject (for example account:u1). Omit for a synthetic test that carries no person",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/test?${orgQuery(orgOf(a, c))}`,
      post({
        ...(a.event ? { event: a.event } : {}),
        ...(a.subject ? { subject: a.subject } : {}),
      }),
    ),
};
