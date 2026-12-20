import { mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-109). */
export const tool: Tool = {
  name: "draft_report",
  access: "write",
  toolset: "analytics",
  op: "POST /assistant/drafts",
  preview: (a) => `draft a saved report from: ${String(a.description).slice(0, 120)}`,
  description:
    "Draft an analytics report from a plain-language description, e.g. weekly signups by country for the last 30 days (POST /assistant/drafts with kind report). Only names (events, attribute keys, the dimension list) reach the model, never data. Creates a DRAFT only (audited as actor=agent): the definition is validated and run once, and preview.rows is the number of rows it returns now. A person with the permission, or a different token whose user holds the approver role (never the identity that drafted it), approves it with POST /assistant/drafts/{id}, which saves the report and answers reportId. List drafts with list_audience_drafts.",
  inputSchema: obj({ orgId: S.org, description: S.str }, ["description"]),
  run: (a, c) =>
    mgmt(
      c,
      "/assistant/drafts",
      post({ orgId: orgOf(a, c), kind: "report", description: str(a, "description") }),
    ),
};
