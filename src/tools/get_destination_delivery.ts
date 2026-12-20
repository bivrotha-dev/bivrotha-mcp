import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations. Sensitive: the captured request and reply carry event data. */
export const tool: Tool = {
  name: "get_destination_delivery",
  access: "sensitive",
  toolset: "config",
  op: "GET /destinations/{id}/deliveries/{deliveryId}",
  preview: (a) =>
    `Read the captured request and reply of delivery ${String(a.deliveryId)} of destination ${String(a.id)}: they hold event data and the read is written to the audit log.`,
  description:
    "One delivery-log row of a destination with every attempt for its event and, when the " +
    "destination keeps bodies (captureBodies failed or all) and the caller may export data, the " +
    "redacted request and the first 4 KiB of the reply, kept 7 days. The bodies carry event data, so " +
    "this needs the user's confirmation (confirmationToken); each read is audited.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", description: "Destination id" },
      deliveryId: { type: "string", description: "deliveryId of a row of the delivery log" },
      confirm: S.confirm,
    },
    ["id", "deliveryId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/deliveries/${enc(str(a, "deliveryId"))}?${orgQuery(orgOf(a, c))}`,
    ),
};
