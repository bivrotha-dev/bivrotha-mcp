import { edge, enc, obj, opt, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent (docs/consent/minors.md). Server credential only: a browser key cannot send ageBand or guardian. */
export const tool: Tool = {
  name: "set_consent",
  access: "sensitive",
  toolset: "people",
  op: "PUT /v1/consent/{subject}",
  edge: true,
  preview: (a) =>
    `Record consent for "${String(a.subject)}"` +
    `${a.ageBand ? ` with age band ${String(a.ageBand)}` : ""}: purposes are granted or denied for the person.`,
  description:
    "Record a person's consent through the edge (PUT /v1/consent/{subject}): grant and deny lists of purposes, plus ageBand (under_13, 13_15, 16_17, adult, unknown) and guardian {ref, method} (CS-62). A band below adult makes the person a minor: advertising, research and clean_room are refused whatever is granted and the scopes that sell, share or contribute are denied. Below the age of consent (the region row's ageOfConsent, else a built-in table, 16 where it lists none) every purpose that needs consent needs a guardian answer, stored as a parental receipt that unlocks first-party purposes only. A body with only ageBand stores it. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      subject: { type: "string", description: "The subject id, e.g. account:u1 or a bare id" },
      grant: {
        type: "array",
        items: { type: "string" },
        description: "Purposes the person grants",
      },
      deny: { type: "array", items: { type: "string" }, description: "Purposes the person denies" },
      noticeVersion: { type: "string" },
      region: { type: "string", description: "Where the person answered: US or CA-QC" },
      ageBand: {
        type: "string",
        enum: ["under_13", "13_15", "16_17", "adult", "unknown"],
        description: "The person's age band; below adult makes them a minor",
      },
      guardian: {
        type: "object",
        description: "A parent or guardian answering for a person below the age of consent",
        properties: {
          ref: {
            type: "string",
            description: "Your reference for the guardian (an id, never an email)",
          },
          method: {
            type: "string",
            description: "How the guardian was verified: email, card, id_check",
          },
        },
        required: ["ref", "method"],
      },
      confirm: S.confirm,
    },
    ["subject"],
  ),
  run: async (a, c) => {
    const body = {
      ...(Array.isArray(a.grant) ? { grant: a.grant } : {}),
      ...(Array.isArray(a.deny) ? { deny: a.deny } : {}),
      ...(opt(a, "noticeVersion") ? { noticeVersion: opt(a, "noticeVersion") } : {}),
      ...(opt(a, "region") ? { region: opt(a, "region") } : {}),
      ...(opt(a, "ageBand") ? { ageBand: opt(a, "ageBand") } : {}),
      ...(a.guardian && typeof a.guardian === "object" ? { guardian: a.guardian } : {}),
    };
    const r = await edge(c, `/v1/consent/${enc(str(a, "subject"))}`, put(body));
    return c.dryRun ? { dryRun: true, wouldHappen: r } : r;
  },
};
