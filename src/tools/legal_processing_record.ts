import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: legal (CS-86, docs/consent/legal-pack.md "Records for your own files"). */
export const tool: Tool = {
  name: "legal_processing_record",
  access: "read",
  toolset: "people",
  op: "GET /legal/processing-record",
  idempotent: true,
  description:
    "The org's record of processing, generated from its live settings (GET /legal/processing-record; needs data.read, and each call is audited as legal.processing_record_export with the digest): controller, purposes with their basis and live receipts, data categories from the event schemas, recipients (enabled destinations, warehouse exports, webhooks), retention, regions, transfers, the sub-processor list, the DPA state and the inputs for a DPIA and a transfer assessment. `digest` compares two exports. It cannot know your lawful-basis reasoning or your recipients outside Bivrotha. format md returns the Article 30 style Markdown.",
  inputSchema: obj({
    orgId: S.org,
    format: { type: "string", enum: ["json", "md"], description: "json (default) or md" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/legal/processing-record?${orgQuery(orgOf(a, c), {
        ...(typeof a.format === "string" && a.format ? { format: a.format } : {}),
      })}`,
    ),
};
