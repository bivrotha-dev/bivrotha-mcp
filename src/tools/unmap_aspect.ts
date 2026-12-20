import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "unmap_aspect",
  access: "sensitive",
  toolset: "events",
  destructive: true,
  op: "DELETE /aspects/mappings",
  preview: (a) =>
    `Remove the mapping of ${String(a.sourcePath)} of ${String(a.event) === "*" ? "every event" : `the event ${String(a.event)}`} to ${String(a.aspect)}: ` +
    "events processed from now on no longer set the aspect from that field; values already on profiles stay.",
  description:
    "Remove one field-to-aspect mapping (DELETE /aspects/mappings): event, sourcePath and aspect " +
    "name it (read them with list_aspect_mappings). Needs a confirmation like every delete.",
  inputSchema: obj(
    {
      orgId: S.org,
      event: S.str,
      sourcePath: S.str,
      aspect: S.str,
      confirm: S.confirm,
    },
    ["event", "sourcePath", "aspect"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/mappings?${orgQuery(orgOf(a, c), {
        event: str(a, "event"),
        sourcePath: str(a, "sourcePath"),
        aspect: str(a, "aspect"),
      })}`,
      { method: "DELETE" },
    ),
};
