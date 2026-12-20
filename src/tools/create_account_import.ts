import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (OP-73): loads data into the organisation, so always sensitive. */
export const tool: Tool = {
  name: "create_account_import",
  access: "sensitive",
  toolset: "config",
  op: "POST /account/imports",
  preview: (a) => {
    const from = a.connectionId
      ? `the bucket of connection ${String(a.connectionId)} (${String(a.prefix ?? "")})`
      : "a manifest URL";
    const config = (a.mode as { scope?: string } | undefined)?.scope === "config";
    const what = config ? "configuration" : "all data";
    return `Load ${what} of an account export from ${from} into this organisation, which must be empty.`;
  },
  description:
    "Load an account export (format bivrotha.account-export.v2) into this empty organisation " +
    "(POST /account/imports). Read it from a bucket connection (connectionId and prefix = " +
    "<prefix>/<exportId>) or from manifestUrl (with partUrls when the parts are not next to it); " +
    "mode.scope config loads only what was set up. It writes rows across every table of the " +
    "organisation, so this needs the user's confirmation (confirmationToken). 409 org_not_empty " +
    "when the organisation has properties. Follow it with get_account_import, which lists the " +
    "credentials to create again.",
  inputSchema: obj({
    orgId: S.org,
    connectionId: S.uuid,
    prefix: S.str,
    manifestUrl: S.str,
    partUrls: { type: "object", additionalProperties: { type: "string" } },
    mode: {
      type: "object",
      properties: { scope: { type: "string", enum: ["config", "all"] } },
    },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, confirmationToken: _t, ...body } = a;
    return mgmt(c, `/account/imports?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
