import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: organizations (OP-22). */
export const tool: Tool = {
  name: "region_migration_report",
  access: "read",
  toolset: "config",
  op: "GET /orgs/{id}/region-migration",
  description:
    "Dry run of moving a whole organization to another region: the properties and their event counts, profiles, consent receipts, audit rows, an estimate of bytes, cellLive and the blockers ('target cell not live' until that region has a cell). Changes nothing. Asking for the migration itself is POST /orgs/{id}/region-migration (not offered here).",
  inputSchema: obj({ orgId: S.org, to: { type: "string", enum: ["us", "eu", "uk", "apac"] } }, [
    "to",
  ]),
  run: (a, c) => {
    const org = orgOf(a, c);
    return mgmt(c, `/orgs/${enc(org)}/region-migration?${orgQuery(org, { to: str(a, "to") })}`);
  },
};
