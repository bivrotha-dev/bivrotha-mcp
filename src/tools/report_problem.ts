import { mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "report_problem",
  access: "write",
  toolset: "billing",
  op: "POST /support/tickets",
  description:
    "Report a problem to Bivrotha support (POST /support/tickets). The ticket carries the org, its plan, " +
    "the log rows of requestIds (the x-request-id of the calls that failed) and the org's last 20 failing " +
    "requests, and is mailed to support. Severity: S1 production down or data loss, S2 major feature " +
    "broken with no workaround, S3 degraded with a workaround, S4 question. The answer has the ticket id, " +
    "when the first response is due and whether an S1 paged the operator (emergency). Only report what " +
    "the user asked to report: the subject and description are read by people.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: { type: "string", maxLength: 200 },
      description: { type: "string", maxLength: 10000 },
      severity: { type: "string", enum: ["S1", "S2", "S3", "S4"] },
      requestIds: {
        ...strs,
        maxItems: 20,
        description: "x-request-id values of failed calls; their log rows are attached",
      },
      contactEmail: {
        type: "string",
        format: "email",
        description: "Where support answers; default the org's technical contact",
      },
    },
    ["subject", "description", "severity"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/support/tickets?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
