import { enc, mgmt, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (toolset config). */
export const tool: Tool = {
  name: "delete_sandbox",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /agents/sandboxes/{orgId}",
  destructive: true,
  preview: (a) =>
    `Delete the sandbox ${String(a.orgId)} now: its token and sessions end, and its keys, properties and data are wiped.`,
  description:
    "Delete one agent sandbox org now (DELETE /agents/sandboxes/{orgId}): its token stops working, " +
    "its keys, properties and data are wiped and the org is removed (no 30-day window). Allowed for " +
    "the sandbox's owner, a caller with keys.manage on its parent org, or the sandbox's own token; " +
    "404 for any other org. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.uuid, confirm: S.confirm }, ["orgId"]),
  run: (a, c) => mgmt(c, `/agents/sandboxes/${enc(str(a, "orgId"))}`, { method: "DELETE" }),
};
