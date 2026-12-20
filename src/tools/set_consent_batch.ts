import { edge, obj, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/**
 * Most rows of one call. The edge takes 1,000; a model writing consent for people gets a smaller
 * cap, so a mistake is a hundred answers, not a thousand. The CLI (`consent import`) and the
 * SDKs' `setConsentBatch` are the way for a backfill.
 */
export const MAX_ROWS = 100;

/** Group: consent (CS-20). */
export const tool: Tool = {
  name: "set_consent_batch",
  access: "sensitive",
  toolset: "people",
  op: "POST /v1/consent/batch",
  edge: true,
  preview: (a) =>
    `Record consent for ${Array.isArray(a.rows) ? a.rows.length : 0} people${a.dryRun === true ? " (a dry run: nothing is stored)" : ""}: each row grants or denies purposes for one person.`,
  description:
    "Record many people's consent in one call (POST /v1/consent/batch, property secret): at most 100 rows here (the edge takes 1000; use `bivrotha consent import` for a file). A row is {subject, grant?, deny?, purposes?, noticeVersion?, region?, collectedAt?, source?, id?, method?, locale?, noticeHash?|noticeText?} and means what set_consent means, plus the time the person answered (collectedAt, RFC 3339, not in the future). Every row is judged on its own: a bad row comes back with its index, the field and the rule, and the others are stored. A row with an `id` sent again writes nothing twice. `dryRun` checks every row and stores nothing. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      rows: {
        type: "array",
        minItems: 1,
        maxItems: MAX_ROWS,
        description: "One entry per person",
        items: {
          type: "object",
          required: ["subject"],
          properties: {
            subject: { type: "string", description: "A bare id, account:<id> or anon:<id>" },
            grant: { type: "array", items: { type: "string" } },
            deny: { type: "array", items: { type: "string" } },
            purposes: { type: "object", description: "{ purpose: true|false }" },
            noticeVersion: { type: "string" },
            region: { type: "string" },
            collectedAt: { type: "string", format: "date-time" },
            source: { type: "string", enum: ["import", "api"] },
            id: { type: "string", maxLength: 128 },
            method: {
              type: "string",
              enum: ["banner", "settings", "signup_form", "import", "api"],
            },
            locale: { type: "string" },
            noticeHash: { type: "string" },
            noticeText: { type: "string" },
          },
        },
      },
      dryRun: { type: "boolean", description: "Check every row and store nothing" },
      confirm: S.confirm,
    },
    ["rows"],
  ),
  run: async (a, c) => {
    const rows = a.rows;
    if (!Array.isArray(rows) || !rows.length) throw new Error("rows is required");
    if (rows.length > MAX_ROWS)
      throw new Error(
        `rows takes at most ${MAX_ROWS} entries here; use bivrotha consent import for a file`,
      );
    rows.forEach((r, i) => {
      if (!r || typeof r !== "object" || Array.isArray(r))
        throw new Error(`rows[${i}] is not an object`);
      if (
        typeof (r as { subject?: unknown }).subject !== "string" ||
        !(r as { subject: string }).subject
      )
        throw new Error(`rows[${i}].subject is required`);
    });
    const dry = a.dryRun === true || c.dryRun === true;
    return edge(c, `/v1/consent/batch${dry ? "?dryRun=1" : ""}`, post({ rows }));
  },
};
