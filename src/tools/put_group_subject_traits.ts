import { groupEdge, groupPath } from "./_group.ts";
import { enc, obj, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "put_group_subject_traits",
  access: "write",
  toolset: "people",
  op: "PUT /v1/groups/{group}/subjects/{subject}",
  edge: true,
  preview: (a) =>
    `write relationship traits (${Object.keys((a.traits as object) ?? {}).join(", ")}) of ${String(a.subject)} at group ${String(a.group)}`,
  description:
    "Merge the traits a group keeps about a person (PUT /v1/groups/{group}/subjects/{subject}); a null value deletes the key, at most 16 KiB per pair. They are personal data: exported and erased with the person, and subject to the property's PII mode. Needs the ingest scope, or a group token with group:relationship:write.",
  inputSchema: obj({ group: S.str, subject: S.str, traits: { type: "object" } }, [
    "group",
    "subject",
    "traits",
  ]),
  run: (a, c) =>
    groupEdge(
      c,
      groupPath(str(a, "group"), `/subjects/${enc(str(a, "subject"))}`),
      put({ traits: a.traits }),
    ),
};
