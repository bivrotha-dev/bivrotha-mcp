import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "remove_from_journey",
  access: "sensitive",
  toolset: "audiences",
  destructive: true,
  op: "DELETE /journeys/{id}/enrolments",
  preview: (a) =>
    `Remove ${String(a.subject)} from journey ${String(a.id)}: their running enrolments end with exit reason removed; sends already queued are not recalled.`,
  description:
    "Remove a person from a journey (DELETE /journeys/{id}/enrolments?subject=): every running " +
    "enrolment of theirs ends with exit reason removed. Sends already queued are not recalled. " +
    "404 when the person was never in the journey; removed: false when every enrolment had ended. " +
    "Needs confirm: true.",
  inputSchema: obj({ orgId: S.org, id: S.uuid, subject: S.str, confirm: S.confirm }, [
    "id",
    "subject",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/enrolments?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`,
      { method: "DELETE" },
    ),
};
