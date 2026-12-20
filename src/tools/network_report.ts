import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network-rules.md#how-to-report). */
export const tool: Tool = {
  name: "network_report",
  access: "write",
  toolset: "config",
  op: "POST /network/reports",
  preview: (a) =>
    `Report ${String(a.domain ?? a.subjectOrgId)} to the network team for ${String(a.reason)}. The report is reviewed by people; it changes nothing for that member by itself.`,
  description:
    "Report another network member (poisoning, scraping, consent, content, other). Name exactly one of domain (a member's site) and subjectOrgId. details is at most 2000 characters. Returns {id, status: received}; GET /network/reports (network_reports) shows the status and outcome. Only report what the user asked you to report.",
  inputSchema: obj(
    {
      orgId: S.org,
      domain: { type: "string", description: "The member's site, e.g. shop.example" },
      subjectOrgId: { type: "string", format: "uuid", description: "The member's org id" },
      reason: { type: "string", enum: ["poisoning", "scraping", "consent", "content", "other"] },
      details: { type: "string", maxLength: 2000 },
    },
    ["reason"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/network/reports?${orgQuery(orgOf(a, c))}`,
      post({
        subject: a.domain ? { domain: a.domain } : { orgId: a.subjectOrgId },
        reason: a.reason,
        ...(a.details ? { details: a.details } : {}),
      }),
    ),
};
