import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "profile_journeys",
  access: "read",
  toolset: "audiences",
  op: "GET /profiles/journeys",
  description:
    "A person's journey history (GET /profiles/journeys?subject=): every journey they are in or " +
    "were in, each send and suppression with its reason code and detail, their test sends, and " +
    "the live journeys they are not in. Use it to answer why a person did or did not get a message.",
  inputSchema: obj(
    { orgId: S.org, subject: { ...S.str, description: "Any identifier of the person" } },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(c, `/profiles/journeys?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`),
};
