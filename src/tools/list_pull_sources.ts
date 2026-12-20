import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: pull sources (IN-40). */
export const tool: Tool = {
  name: "list_pull_sources",
  access: "read",
  toolset: "config",
  op: "GET /sources/pulls",
  description:
    "Pull sources of the organisation with each one's last run (GET /sources/pulls): scheduled fetches " +
    "of a vendor API (a connector of the catalog) or a bucket (s3, gcs, azure, r2). Shows status, next run, " +
    "failures and what the last run fetched, accepted and found already queued. Never the credential.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/sources/pulls?${orgQuery(orgOf(a, c))}`),
};
