import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "delete_audience",
  access: "sensitive",
  toolset: "audiences",
  destructive: true,
  op: "DELETE /audiences/{id}",
  preview: (a) =>
    `Delete audience ${String(a.id)}: its members and bindings go with it${a.force === true ? ", although journeys, flags, exports or audiences may still read it" : ""}.`,
  description:
    "Delete an audience. Call with dryRun: true first: the answer carries usedBy (the live journeys, enabled flags, exports, audiences and destinations that read it) and blocked (true when they would stop the delete, 409 audience_in_use). force: true deletes anyway and the audit entry keeps the list. emit: all announces every member as exited (default none). Needs confirm: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      force: {
        type: "boolean",
        description: "Delete although something still reads the audience.",
      },
      emit: {
        type: "string",
        enum: ["all", "none"],
        description: "Announce the members as exited (default none).",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) => {
    const q = `${orgQuery(orgOf(a, c))}${a.force === true ? "&force=1" : ""}`;
    const emit = typeof a.emit === "string" ? `&emit=${enc(a.emit)}` : "";
    return mgmt(c, `/audiences/${enc(str(a, "id"))}?${q}${emit}`, { method: "DELETE" });
  },
};
