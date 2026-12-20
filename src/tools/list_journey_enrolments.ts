import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "list_journey_enrolments",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/{id}/enrolments",
  description:
    "Who is in a journey (GET /journeys/{id}/enrolments): one row per enrolment with the step the " +
    "person is at, status (active or done), when they entered, when they run next, whether they are " +
    "in the holdout, how a finished one ended (exitReason: a code of the journey reason list) and " +
    "how many sends and suppressions it made. Filter with status, step, holdout and subject; page " +
    "with limit and cursor.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      status: { type: "string", enum: ["active", "done"] },
      step: { ...S.str, description: "Only enrolments at this step" },
      holdout: {
        type: "boolean",
        description: "Only the holdout group (true) or only the treated (false)",
      },
      subject: { ...S.str, description: "Only this person (any identifier of theirs)" },
      limit: { type: "integer", minimum: 1, maximum: 200 },
      cursor: S.str,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/enrolments?${orgQuery(orgOf(a, c), {
        status: opt(a, "status"),
        step: opt(a, "step"),
        holdout: typeof a.holdout === "boolean" ? String(a.holdout) : undefined,
        subject: opt(a, "subject"),
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
