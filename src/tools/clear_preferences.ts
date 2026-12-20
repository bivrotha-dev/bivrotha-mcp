import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PF-80). */
export const tool: Tool = {
  name: "clear_preferences",
  access: "write",
  toolset: "people",
  op: "DELETE /profiles/preferences",
  destructive: true,
  sensitiveWhen: () => true,
  preview: (a) =>
    `Clear every ${String(a.source ?? "stated")} preference of ${String(a.subject)}${a.aspect ? ` for the aspect ${String(a.aspect)}` : ""}.`,
  description:
    "Clear a subject's stored preferences. By default only stated values go; inferred and network values stay and are shown afterwards. source chooses stated, inferred, network or all (or a list such as inferred,network). Interests and the read-time inferred category are never touched. Answers cleared and bySource. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      confirm: S.confirm,
      propertyId: S.property,
      aspect: {
        type: "string",
        description:
          "Remove one entry of the aspects preference (a correction, or an unknown mark), back to letting the data decide; nothing else is cleared (PF-122)",
      },
      source: {
        type: "string",
        description:
          "stated (default), inferred, network, all, or a comma-separated list of the first three",
      },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
        source: opt(a, "source"),
        aspect: opt(a, "aspect"),
      })}`,
      { method: "DELETE" },
    ),
};
