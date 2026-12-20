import { enc, mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences (AJ-26: people added by hand, optionally for a time). */
export const tool: Tool = {
  name: "add_audience_members",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences/{id}/members",
  preview: (a) =>
    `Add ${Array.isArray(a.subjects) ? a.subjects.length : 0} people to audience ${String(a.audienceId)} by hand` +
    `${typeof a.expiresAt === "string" ? `, until ${a.expiresAt}` : ""}. Each gets an audience_entered with cause manual.`,
  description:
    "Add up to 1,000 people to an audience by hand (a static list, or a rule audience: they stay until " +
    "removed or expired). A subject is a key, an e-mail address (resolved to the person it names), " +
    "hashed_email:<sha256>, contact:<token> or ext:<namespace>:<id>. expiresAt (an ISO time in the future) " +
    "makes them leave then, with audience_exited cause expired; adding a member again sets or, with null, " +
    "clears it. The answer has added, updated, unchanged, expiring and unresolved (identifiers that named " +
    "nobody; set createMissing to keep e-mail and account references that name nobody yet). For a bigger " +
    "list use the CSV import (POST /audiences/{id}/members/import).",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: S.uuid,
      subjects: { ...strs, minItems: 1, maxItems: 1000, description: "The people to add" },
      expiresAt: {
        type: ["string", "null"],
        description: "ISO 8601 time in the future when they leave; null clears an earlier expiry",
      },
      idType: {
        type: "string",
        enum: ["auto", "subject", "email", "hashed_email", "account"],
        description: "What the subjects are (default auto)",
      },
      createMissing: { type: "boolean", description: "Keep references that name nobody yet" },
    },
    ["audienceId", "subjects"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(String(a.audienceId))}/members?${orgQuery(orgOf(a, c))}`,
      post({
        add: a.subjects,
        ...(a.expiresAt !== undefined ? { expiresAt: a.expiresAt } : {}),
        ...(a.idType ? { idType: a.idType } : {}),
        ...(typeof a.createMissing === "boolean" ? { createMissing: a.createMissing } : {}),
      }),
    ),
};
