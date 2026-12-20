import { enc, mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "enrol_in_journey",
  access: "sensitive",
  toolset: "audiences",
  op: "POST /journeys/{id}/enrolments",
  preview: (a) =>
    `Enrol ${String(a.subject)} in journey ${String(a.id)}${typeof a.step === "string" ? ` at step ${a.step}` : ""}: the person starts receiving its messages (consent, caps and quiet hours still apply).`,
  description:
    "Enrol a subject in a live journey by hand (POST /journeys/{id}/enrolments). The journey must be " +
    "live (409 not_live), the person must have a profile (404 subject_not_found), and a person who " +
    "is in it already answers 409 already_enrolled. step starts at another step; skipHoldout treats " +
    "the person whatever the holdout draw says; enrolKey is for a journey that keys its enrolments. " +
    "Needs confirm: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      subject: S.str,
      step: S.str,
      skipHoldout: { type: "boolean" },
      enrolKey: S.str,
      confirm: S.confirm,
    },
    ["id", "subject"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, confirm: _c, ...body } = a;
    return mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/enrolments`,
      post({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
