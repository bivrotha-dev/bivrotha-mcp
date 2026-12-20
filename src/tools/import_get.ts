import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: import runs (EV-96). */
export const tool: Tool = {
  name: "import_get",
  access: "read",
  toolset: "events",
  op: "GET /imports/{id}",
  description:
    "One import run: status (queued, running, completed, failed, cancelled), rows by what became of them (read, accepted, duplicate, quarantined, rejected, anonymous), cursorRow, the time range of the accepted rows, the error of a failed run and rejectedUrl for the refused rows. Poll it until status is not queued or running.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) => mgmt(c, `/imports/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`),
};
