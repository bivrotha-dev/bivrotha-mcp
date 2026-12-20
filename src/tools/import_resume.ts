import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: import runs (EV-96). */
export const tool: Tool = {
  name: "import_resume",
  access: "write",
  toolset: "events",
  op: "POST /imports/{id}/resume",
  idempotent: true,
  description:
    "Continue a failed or cancelled import run from its cursor: a url run goes back to the queue and skips the rows already handled (its link is kept for 7 days); an upload run opens again for the next chunk. A completed run cannot be resumed. Check the error with import_get first.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/imports/${enc(str(a, "id"))}/resume?${orgQuery(orgOf(a, c))}`, post({})),
};
