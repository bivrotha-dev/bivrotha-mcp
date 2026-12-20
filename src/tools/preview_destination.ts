import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations. */
export const tool: Tool = {
  name: "preview_destination",
  access: "read",
  toolset: "config",
  op: "POST /destinations/{id}/preview",
  description:
    "Preview the request a destination would send for a sample event (POST /destinations/{id}/preview): the " +
    "event filter, sensitive-field policy, event_map, fieldMap rules and the driver or template run as for a " +
    "real send, and the answer is each HTTP request (method, url, headers, body) with secrets masked, plus " +
    "warnings for fieldMap rules that produced no field and a reason when the event would not be sent. Nothing " +
    "is sent or logged. Omit event to preview the synthetic bivrotha.test event.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", description: "Destination id" },
      event: {
        type: "object",
        description: "Sample event: name, and optionally attributes, context and subject",
        properties: {
          name: { type: "string" },
          attributes: { type: "object" },
          context: { type: "object" },
          subject: { type: "string" },
        },
        required: ["name"],
      },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/preview?${orgQuery(orgOf(a, c))}`,
      post(a.event ? { event: a.event } : {}),
    ),
};
