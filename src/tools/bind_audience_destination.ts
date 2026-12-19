import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: the audience's members leave the platform). */
export const tool: Tool = {
  name: "bind_audience_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/bindings",
  preview: (a) =>
    `Send audience ${String(a.audienceId)} to destination ${String(a.destinationId)}: its members will be sent there.`,
  description:
    "Bind an audience to an existing destination whose catalog entry has audienceSync (a list id, an audience id " +
    "in `config`; the catalog's bindingFields name them). A destination with a binding receives audience events " +
    "only through its bindings. The current members are sent unless sync is false. Needs the user's confirmation " +
    "(confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      destinationId: S.uuid,
      audienceId: S.uuid,
      config: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "The binding's own settings, e.g. {list_id: '123'}",
      },
      events: {
        type: "array",
        items: { type: "string", enum: ["audience_entered", "audience_exited"] },
        description: "Default both",
      },
      sync: { type: "boolean", description: "Send the current members now (default true)" },
      confirm: S.confirm,
    },
    ["destinationId", "audienceId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "destinationId"))}/bindings?${orgQuery(orgOf(a, c))}`,
      post({
        audienceId: a.audienceId,
        ...(a.config ? { config: a.config } : {}),
        ...(a.events ? { events: a.events } : {}),
        ...(typeof a.sync === "boolean" ? { sync: a.sync } : {}),
      }),
    ),
};
