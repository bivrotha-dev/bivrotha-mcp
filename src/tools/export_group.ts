import { enc, mgmt, obj, orgOf, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. MK-13. */
export const tool: Tool = {
  name: "export_group",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups/export",
  description:
    "What the organisation holds about one group (a store, a seller), as counts (GET /profiles/groups/export). " +
    "Reads the whole NDJSON export and answers its manifest and the number of rows per table, and whether the " +
    "file is complete (it ends with the done line). The rows themselves are not returned: they are personal " +
    "data, a file for the controller. Download the file with `bivrotha group export <group> --out file.ndjson`, " +
    "or GET /api/v1/profiles/groups/export. `subject` limits it to one person in the group. To erase the " +
    "group's data use erase_group.",
  inputSchema: obj(
    {
      orgId: S.org,
      group: S.str,
      subject: { type: "string", description: "Only the rows of this person, in this group" },
    },
    ["group"],
  ),
  run: async (a, c) => {
    const q = new URLSearchParams({ orgId: orgOf(a, c), group: str(a, "group") });
    if (typeof a.subject === "string" && a.subject) q.set("subject", a.subject);
    const raw = await mgmt(c, `/profiles/groups/export?${q}`);
    const text = typeof raw === "string" ? raw : JSON.stringify(raw);
    const counts: Record<string, number> = {};
    let manifest: unknown = null;
    let done: unknown = null;
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      const l = JSON.parse(line) as {
        manifest?: unknown;
        table?: string;
        done?: boolean;
      };
      if (l.manifest) manifest = l.manifest;
      else if (l.done) done = l;
      else if (l.table) counts[l.table] = (counts[l.table] ?? 0) + 1;
    }
    return {
      group: str(a, "group"),
      complete: done !== null,
      manifest,
      counts,
      download: `GET /api/v1/profiles/groups/export?orgId=${enc(orgOf(a, c))}&group=${enc(str(a, "group"))}`,
    };
  },
};
