import { edge, obj, post } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Most subjects of one POST /v1/consent/lookup. */
export const MAX_SUBJECTS = 1000;

/** Group: consent (CS-20, docs/consent/regions-and-defaults.md "Bulk write and read"). */
export const tool: Tool = {
  name: "consent_lookup",
  access: "read",
  toolset: "people",
  op: "POST /v1/consent/lookup",
  edge: true,
  idempotent: true,
  description:
    "What many people have agreed to, in one call (POST /v1/consent/lookup, property secret): up to 1000 subjects, answered in the order asked as {subject, found, purposes, denied, state}. A person nothing is known about is found:false, never an error. `region` judges the region defaults. No receipts: use get_consent_subject for one person's receipts.",
  inputSchema: obj(
    {
      subjects: {
        type: "array",
        minItems: 1,
        maxItems: MAX_SUBJECTS,
        items: { type: "string", minLength: 1 },
        description: "The ids events carry: a bare id, account:<id> or anon:<id>",
      },
      region: { type: "string", description: "Judge the defaults for this region: US or CA-QC" },
    },
    ["subjects"],
  ),
  run: (a, c) => {
    const subjects = a.subjects;
    if (!Array.isArray(subjects) || !subjects.length) throw new Error("subjects is required");
    if (subjects.length > MAX_SUBJECTS)
      throw new Error(`subjects takes at most ${MAX_SUBJECTS} entries`);
    return edge(
      c,
      "/v1/consent/lookup",
      post({ subjects, ...(typeof a.region === "string" && a.region ? { region: a.region } : {}) }),
    );
  },
};
