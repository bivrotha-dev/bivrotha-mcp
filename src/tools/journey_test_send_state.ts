import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_test_send_state",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/{id}/test-send/{sendId}",
  description:
    "The state of a test send (GET /journeys/{id}/test-send/{sendId}): pending, delivered, failed or " +
    "suppressed, with the reason code and detail. Poll until it is not pending.",
  inputSchema: obj({ orgId: S.org, id: S.uuid, sendId: S.str }, ["id", "sendId"]),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/test-send/${enc(str(a, "sendId"))}?${orgQuery(orgOf(a, c))}`,
    ),
};
