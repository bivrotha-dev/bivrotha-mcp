import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: debugging (DX-75). */
export const tool: Tool = {
  name: "list_requests",
  access: "read",
  toolset: "debug",
  op: "GET /requests",
  description:
    "Recent management API and edge requests of the org, newest first (GET /requests): status, " +
    "error code, actor and duration, no headers or bodies. Filter with status (error or ok), " +
    "source (api or edge), since (ISO time) and limit (default 50). Use status: error to see " +
    "what is failing; get_request reads one by its id. deprecated: true answers the report of " +
    "deprecated calls instead (GET /requests?deprecated=1): the calls of the last 30 days that used " +
    "a deprecated route, parameter or field, grouped by route and token with count, successor and " +
    "sunset; use it to plan migrations.",
  inputSchema: obj({
    orgId: S.org,
    status: { enum: ["error", "ok"] },
    source: { enum: ["api", "edge"] },
    since: { type: "string", format: "date-time" },
    deprecated: { type: "boolean" },
    limit: { type: "integer", minimum: 1 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/requests?${orgQuery(orgOf(a, c), {
        status: opt(a, "status"),
        source: opt(a, "source"),
        since: opt(a, "since"),
        deprecated: a.deprecated === true ? "1" : undefined,
        limit: num(a, "limit"),
      })}`,
    ),
};
