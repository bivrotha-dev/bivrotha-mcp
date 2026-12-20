import { call, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "list_sensitive_terms",
  access: "read",
  toolset: "people",
  op: "GET /events/sensitive-terms",
  description:
    "The sensitive-term list with the descriptor-field rule (GET /events/sensitive-terms; public, needs no token): the fields that describe an item (title, name, category, description), what a match there does (the event is kept, counted, builds no interest and stays inside the org) and what it does elsewhere (quarantine), and each term with its languages, strength and scope (free_text terms never match a descriptor field).",
  inputSchema: obj({
    version: {
      type: "integer",
      description: "The version you expect; any other version than the current one is a 404",
    },
  }),
  run: (a, c) =>
    call(
      c,
      `${c.apiUrl}/api/v1/events/sensitive-terms${
        typeof a.version === "number" ? `?version=${Math.trunc(a.version)}` : ""
      }`,
      {},
    ),
};
