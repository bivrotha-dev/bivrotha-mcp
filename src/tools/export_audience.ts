import { enc, mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences (AJ-28: the members in chosen columns, made in the background). */
export const tool: Tool = {
  name: "export_audience",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences/{id}/exports",
  preview: (a) =>
    typeof a.exportId === "string"
      ? `Read export ${a.exportId} of audience ${String(a.audienceId)}.`
      : `Export the members of audience ${String(a.audienceId)} in ${
          Array.isArray(a.columns) && a.columns.length ? a.columns.join(", ") : "the subject column"
        } as a background job (audited).`,
  description:
    "Export the members of an audience in the columns you choose, as a file made in the background (no row limit, 100 MB gzip at most, kept 7 days). Without exportId it starts the export and answers {id, status: 'pending'}; with exportId it reads that export: status (pending, running, done, failed), rows, bytes, withheldColumns (columns policy left empty for the purpose) and, when done, a one-time downloadUrl good for 15 minutes. Columns (at most 30): subject, profileId, enteredAt, source, expiresAt, trait.<path>, computed.<name>, score.<model>, feature.<key>, preference.<key>, id.account, id.external.<namespace>, id.hashed_email, id.hashed_phone (hashed ids need an advertising or messaging purpose; raw e-mail and phone are never exported).",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      exportId: {
        type: "string",
        format: "uuid",
        description: "Read this export instead of starting one",
      },
      columns: { ...strs, maxItems: 30, description: "Columns, in order (default subject)" },
      purpose: { type: "string", description: "Consent purpose (default: the audience's own)" },
      channel: {
        type: "string",
        enum: ["email", "sms", "push", "chat", "in_app", "ads", "all"],
        description: "Leave out the people on this channel's suppression list",
      },
      format: { type: "string", enum: ["csv", "ndjson"], description: "Default csv" },
      dedupe: {
        type: "string",
        enum: ["profile", "subject"],
        description: "profile (default): one row per person; subject: one row per key",
      },
    },
    ["audienceId"],
  ),
  run: (a, c) => {
    const id = enc(String(a.audienceId));
    if (typeof a.exportId === "string")
      return mgmt(c, `/audiences/${id}/exports/${enc(a.exportId)}?${orgQuery(orgOf(a, c))}`);
    const { orgId: _o, audienceId: _a, exportId: _e, ...body } = a;
    return mgmt(c, `/audiences/${id}/exports?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
