import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "record_fixture",
  access: "read",
  toolset: "debug",
  op: "GET /debug/fixture",
  description:
    "Record one person of a property as a test fixture: their events (oldest first), profile, the flag decisions they get, their audiences and what each recommendation slot shows them. Always scrubbed on the server: ids become subject_1, account_1, ...; IP, user agent, precise geography and referrer query strings are removed; sensitive, personal-looking and free-text values become <redacted>; times move so the first event is at 2000-01-01T00:00:00Z; event ids are new. Save the answer as fixtures.json: `bivrotha dev --fixtures fixtures.json` serves it, and `memoryEdge().load(loadFixture(\"fixtures.json\"))` from @bivrotha/node/testing replays it in tests. The call is written to the audit log. Give subject (any id of the person) and optionally propertyId, since (RFC 3339) and limit (1 to 500, default 100).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      subject: S.str,
      since: { type: "string", description: "RFC 3339 time; default 30 days back" },
      limit: { type: "integer", minimum: 1, maximum: 500 },
    },
    ["subject"],
  ),
  run: (a, c) => {
    const subject = opt(a, "subject");
    if (!subject) throw new Error("subject is required");
    const propertyId = opt(a, "propertyId") ?? c.propertyId;
    if (!propertyId) throw new Error("propertyId is required (or configure a property)");
    const limit = a.limit === undefined ? undefined : String(a.limit);
    const q = orgQuery(orgOf(a, c), { propertyId, subject, since: opt(a, "since"), limit });
    return mgmt(c, `/debug/fixture?${q}`);
  },
};
