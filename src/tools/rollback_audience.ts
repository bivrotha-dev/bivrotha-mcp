import { enc, json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "rollback_audience",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences/{id}/versions/{version}/activate",
  description:
    "Put an earlier version of an audience back. It never rewrites history: the old version is saved as a NEW one (restoredFrom names it) through the same checks as an edit. It restores the definition and settings, not data: people who left because their events aged out do not come back. emit says whether the people it moves are announced (default all). Call with dryRun: true first: the answer carries wouldEnter, wouldExit, size and sizeAfter.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      version: { type: "integer", minimum: 1 },
      emit: { type: "string", enum: ["all", "none"] },
      note: { type: "string", maxLength: 500 },
    },
    ["id", "version"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "id"))}/versions/${enc(String(a.version))}/activate?${orgQuery(orgOf(a, c))}`,
      {
        method: "POST",
        ...json({
          ...(opt(a, "emit") ? { emit: opt(a, "emit") } : {}),
          ...(opt(a, "note") ? { note: opt(a, "note") } : {}),
        }),
      },
    ),
};
