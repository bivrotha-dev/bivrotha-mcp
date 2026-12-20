import { edge, obj, post } from "./_lib.ts";
import type { Tool } from "./_types.ts";
import { operatorFields } from "./set_traits.ts";

/** Most rows of one POST /v1/traits/batch. */
export const MAX_ROWS = 1000;

/** One row of the tool's `rows` as the row the edge reads; throws on a row that cannot be sent. */
export function traitRow(r: unknown, i: number): Record<string, unknown> {
  if (!r || typeof r !== "object" || Array.isArray(r))
    throw new Error(`rows[${i}] is not an object`);
  const row = r as Record<string, unknown>;
  const account = row.accountId;
  if (typeof account !== "string" || !account) throw new Error(`rows[${i}].accountId is required`);
  const ops = operatorFields(row);
  const traits = row.traits;
  if (traits !== undefined && (!traits || typeof traits !== "object" || Array.isArray(traits)))
    throw new Error(`rows[${i}].traits must be an object`);
  if (!traits && !Object.keys(ops).some((k) => k !== "scope"))
    throw new Error(`rows[${i}] sets nothing: give traits or an operator`);
  return {
    subject: { accountId: account },
    ...(traits ? { attributes: traits } : {}),
    ...ops,
    ...(typeof row.occurredAt === "string" ? { occurredAt: row.occurredAt } : {}),
    ...(typeof row.eventId === "string" ? { eventId: row.eventId } : {}),
  };
}

/** Group: profiles (EV-75). */
export const tool: Tool = {
  name: "set_traits_bulk",
  access: "write",
  toolset: "people",
  op: "POST /v1/traits/batch",
  edge: true,
  description:
    "Write traits for many accounts in one call (POST /v1/traits/batch, property secret): a sync, at most 1000 rows. " +
    "Each row is {accountId, traits?, setOnce?, inc?, append?, remove?, unset?, scope?, occurredAt?, eventId?} and means what set_traits means for one person. " +
    "Rows are stored like imported history: not billed as live events, profile only (nothing is sent on from them), and a value with an older occurredAt never replaces a newer trait. " +
    "Answers with one receipt per row, in order; a rejected row names its fields as events[i].<field> and the others are stored. " +
    "`atomic` stores nothing when any row is rejected. Use set_traits for one person.",
  inputSchema: obj(
    {
      rows: {
        type: "array",
        minItems: 1,
        maxItems: MAX_ROWS,
        description: "One entry per account",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["accountId"],
          properties: {
            accountId: { type: "string" },
            traits: { type: "object", description: "Plain trait values; null removes a trait" },
            setOnce: { type: "object" },
            inc: { type: "object" },
            append: { type: "object" },
            remove: { type: "object" },
            unset: { type: "array", items: { type: "string" } },
            scope: { type: "string", enum: ["org", "property"] },
            occurredAt: { type: "string", format: "date-time" },
            eventId: { type: "string" },
          },
        },
      },
      purposes: {
        type: "array",
        items: { type: "string" },
        description: "Purposes of every row; default PURPOSE_PERSONALIZATION",
      },
      atomic: { type: "boolean", description: "All or nothing" },
    },
    ["rows"],
  ),
  run: (a, c) => {
    const rows = a.rows;
    if (!Array.isArray(rows) || !rows.length) throw new Error("rows is required");
    if (rows.length > MAX_ROWS) throw new Error(`rows takes at most ${MAX_ROWS} entries`);
    const body = {
      purposes:
        Array.isArray(a.purposes) && a.purposes.length ? a.purposes : ["PURPOSE_PERSONALIZATION"],
      traits: rows.map(traitRow),
    };
    return edge(c, `/v1/traits/batch${a.atomic === true ? "?atomic=1" : ""}`, post(body));
  },
};
