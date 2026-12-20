import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: debugging (DX-75). */
export const tool: Tool = {
  name: "get_request",
  access: "read",
  toolset: "debug",
  op: "GET /requests",
  description:
    "One recent management API or edge request by its id (GET /requests?requestId=): the " +
    "`x-request-id` header or the `requestId` of an error body. Returns {requests: [...]} with " +
    "the request's status, error code, actor and duration (no headers, query string or body). " +
    "Kept 30 days. Use it to find out why a call failed after the fact.",
  inputSchema: obj(
    {
      orgId: S.org,
      requestId: { ...S.str, description: "x-request-id of the call, or requestId of its error" },
    },
    ["requestId"],
  ),
  run: (a, c) => mgmt(c, `/requests?${orgQuery(orgOf(a, c), { requestId: str(a, "requestId") })}`),
};
