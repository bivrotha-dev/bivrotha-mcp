import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "requests_search",
  access: "read",
  toolset: "config",
  op: "GET /requests",
  description:
    "Search the org's request log (GET /requests): management API and edge calls, newest first, kept 30 days. " +
    "Filter by requestId (an x-request-id header or the requestId of an error), status (error or ok), source " +
    "(api or edge), since and until (ISO times), pathPrefix, route (the matched pattern, e.g. " +
    "/v1/profiles/{subject}), keyId, propertyId, statusCode (exact, or a class such as 5xx), method and " +
    "minDurationMs. limit is at most 1000; when more rows match the answer has nextCursor, to pass back as cursor.",
  inputSchema: obj({
    orgId: S.org,
    requestId: S.str,
    status: { type: "string", enum: ["error", "ok"] },
    source: { type: "string", enum: ["api", "edge"] },
    since: { type: "string", format: "date-time" },
    until: { type: "string", format: "date-time" },
    pathPrefix: S.str,
    route: S.str,
    keyId: S.str,
    propertyId: S.property,
    statusCode: { type: "string", description: "503, or a class: 4xx, 5xx" },
    method: S.str,
    minDurationMs: { type: "integer", minimum: 0 },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: { type: "string", description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/requests?${orgQuery(orgOf(a, c), {
        requestId: opt(a, "requestId"),
        status: opt(a, "status"),
        source: opt(a, "source"),
        since: opt(a, "since"),
        until: opt(a, "until"),
        pathPrefix: opt(a, "pathPrefix"),
        route: opt(a, "route"),
        keyId: opt(a, "keyId"),
        propertyId: opt(a, "propertyId"),
        statusCode: opt(a, "statusCode"),
        method: opt(a, "method"),
        minDurationMs: typeof a.minDurationMs === "number" ? String(a.minDurationMs) : undefined,
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
