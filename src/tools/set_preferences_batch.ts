import { mgmt, obj, opt, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PF-77). */
export const tool: Tool = {
  name: "set_preferences_batch",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/preferences/batch",
  idempotent: true,
  description:
    "Write preferences for up to 1000 people in one call. Each row is {subject, values, source?, confidence?, setAt?, actor?}; setAt is the value's original time (RFC 3339, not in the future), and a stored value newer than it is kept. Answers a result per row (status, changed, skipped, error) plus written, failed and ok: one bad row never stops the others. Rows without actor are recorded as your member id.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      rows: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: obj(
          {
            subject: { type: "string", minLength: 1, maxLength: 512 },
            values: {
              type: "object",
              description: "key -> value; null clears the key (1..50 keys)",
            },
            source: { type: "string", enum: ["stated", "inferred", "network"] },
            confidence: { type: "number", minimum: 0, maximum: 1 },
            setAt: { type: "string", format: "date-time" },
            actor: { type: "string", minLength: 1, maxLength: 128 },
          },
          ["subject", "values"],
        ),
      },
    },
    ["rows"],
  ),
  run: (a, c) => {
    if (!Array.isArray(a.rows) || a.rows.length < 1 || a.rows.length > 1000)
      throw new Error("rows must be an array of 1..1000 rows");
    return mgmt(
      c,
      `/profiles/preferences/batch?${orgQuery(orgOf(a, c), {
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      put({ rows: a.rows }),
    );
  },
};
