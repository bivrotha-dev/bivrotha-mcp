import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: preferences (PREF-1, PREF-5). */
export const tool: Tool = {
  name: "set_preferences",
  access: "write",
  description:
    "Set preferences of a subject: values maps key to value (null clears a key). Recorded as set by your member id; a stated value wins over inferred and network ones.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      values: { type: "object" },
      source: { type: "string", enum: ["stated", "inferred", "network"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
    },
    ["subject", "values"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      put({
        values: a.values,
        ...(a.source ? { source: a.source } : {}),
        ...(typeof a.confidence === "number" ? { confidence: a.confidence } : {}),
      }),
    ),
};
