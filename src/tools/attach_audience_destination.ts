import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audience destinations (AJ-29; always sensitive: the audience's members leave the platform). */
export const tool: Tool = {
  name: "attach_audience_destination",
  access: "sensitive",
  toolset: "audiences",
  op: "POST /audiences/{id}/destinations",
  preview: (a) =>
    a.type === "webhook"
      ? `Send audience ${String(a.audienceId)} to ${String(a.url)}: its membership changes will be posted there, signed.`
      : `Attach audience ${String(a.audienceId)} to destination ${String(a.destinationId)}: its members will be sent there.`,
  description:
    "Attach an audience to a destination that takes membership (`membership: true` in the destination catalog: " +
    "an ads audience, an email-tool list, a signed webhook). type 'destination' (default) needs destinationId and, " +
    "where the driver asks for one, config (a list id, an audience id; the catalog's bindingFields name them). " +
    "type 'webhook' needs url (https) and creates a signed webhook; its answer carries the signing secret once. " +
    "The current members are sent unless sync is false. The answer's status says pending, syncing, in_sync or " +
    "degraded with counters (read it later with audience_destination_status). A driver that takes no membership " +
    "answers 422 destination_not_membership_capable. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      type: {
        type: "string",
        enum: ["destination", "webhook"],
        description: "Default destination",
      },
      destinationId: { ...S.uuid, description: "type destination: the destination to attach" },
      url: { type: "string", description: "type webhook: the https endpoint" },
      config: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "type destination: the attachment's own settings, e.g. {list_id: '123'}",
      },
      events: {
        type: "array",
        items: { type: "string", enum: ["audience_entered", "audience_exited"] },
        description: "Default both (a webhook needs at least one)",
      },
      sync: { type: "boolean", description: "Send the current members now (default true)" },
      confirm: S.confirm,
    },
    ["audienceId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "audienceId"))}/destinations?${orgQuery(orgOf(a, c))}`,
      post(
        a.type === "webhook"
          ? {
              type: "webhook",
              url: a.url,
              events: a.events ?? ["audience_entered", "audience_exited"],
            }
          : {
              type: "destination",
              destinationId: a.destinationId,
              ...(a.config ? { config: a.config } : {}),
              ...(a.events ? { events: a.events } : {}),
              ...(typeof a.sync === "boolean" ? { sync: a.sync } : {}),
            },
      ),
    ),
};
