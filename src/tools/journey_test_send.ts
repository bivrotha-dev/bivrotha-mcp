import { enc, mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_test_send",
  access: "sensitive",
  toolset: "audiences",
  openWorld: true,
  op: "POST /journeys/{id}/test-send",
  preview: (a) =>
    `Send step ${String(a.step)} of journey ${String(a.id)} once to ${String(a.subject)}: a real message goes out, flagged as a test.`,
  description:
    "Send one step of a published journey once to an allow-listed person (POST /journeys/{id}/test-send): " +
    "a subject in the journey settings testSubjects, or email:<address> of a member of the org. The " +
    "message goes through the normal outbox flagged test and no counter, cap or statistic counts it; " +
    "the person's consent still applies (200 suppressed, reason consent, when it is not granted). " +
    "At most 20 an hour. Poll the sendId with journey_test_send_state. Needs confirm: true because " +
    "a real message is sent.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      step: { ...S.str, description: "A send step of the journey" },
      subject: S.str,
      version: {
        type: "integer",
        minimum: 1,
        description: "A published version; default the latest",
      },
      data: { type: "object", description: "Replaces the step's data" },
      confirm: S.confirm,
    },
    ["id", "step", "subject"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, confirm: _c, ...body } = a;
    return mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/test-send`,
      post({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
