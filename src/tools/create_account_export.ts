import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (IN-61): data leaves the platform, so always sensitive. */
export const tool: Tool = {
  name: "create_account_export",
  access: "sensitive",
  toolset: "config",
  op: "POST /account/exports",
  preview: (a) => {
    const what = Array.isArray(a.tables)
      ? `the tables ${a.tables.join(", ")}`
      : `the ${String(a.scope ?? "all")} tables`;
    const where = a.connectionId
      ? "the bucket of that connection"
      : "the platform bucket, with download links";
    return `Start a background export of ${what} of the whole organisation to ${where}.`;
  },
  description:
    "Start an account export in the background (POST /account/exports): one gzip NDJSON file per " +
    "table and a manifest, written to the bucket of an s3, gcs or azure warehouse connection " +
    "(connectionId) or kept 7 days in the platform bucket. A full copy of the organisation's data " +
    "leaves Bivrotha, so this needs the user's confirmation (confirmationToken). Follow it with " +
    "get_account_export.",
  inputSchema: obj({
    orgId: S.org,
    scope: { type: "string", enum: ["config", "data", "all"] },
    tables: { type: "array", items: { type: "string" } },
    since: { type: "string", format: "date-time" },
    connectionId: S.uuid,
    prefix: S.str,
    schedule: {
      type: "object",
      properties: { intervalSeconds: { type: "integer", minimum: 3600, maximum: 2592000 } },
      required: ["intervalSeconds"],
    },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, confirmationToken: _t, ...body } = a;
    return mgmt(c, `/account/exports?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
