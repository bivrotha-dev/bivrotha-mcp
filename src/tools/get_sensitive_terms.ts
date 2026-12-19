import { call, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent. */
export const tool: Tool = {
  name: "get_sensitive_terms",
  access: "read",
  toolset: "people",
  op: "GET /consent/sensitive-terms",
  description:
    "The sensitive-term list the event scanner holds events against, with its version and " +
    "matching rule (GET /consent/sensitive-terms; public, needs no token). Each entry has the " +
    "term, the languages it applies to and its strength: a strong term (or a hit in an " +
    "attribute key) holds the event back, an ambiguous term in a value keeps it and blocks " +
    "inference from that field. Mark a field as describing an item (put_schema_settings " +
    "subjectMatter) to keep product titles from being held.",
  inputSchema: obj({
    version: {
      type: "integer",
      description: "The version you expect; any other version than the current one is a 404",
    },
  }),
  run: (a, c) =>
    // public route: no token is sent, so the tool works before any credentials are set
    call(
      c,
      `${c.apiUrl}/api/v1/consent/sensitive-terms${
        typeof a.version === "number" ? `?version=${Math.trunc(a.version)}` : ""
      }`,
      {},
    ),
};
