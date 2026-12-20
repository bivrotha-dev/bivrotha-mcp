import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: consent and erasure (docs/consent/revoke.md, Tombstones). */
export const tool: Tool = {
  name: "get_tombstone",
  access: "read",
  toolset: "people",
  op: "GET /consent/tombstones",
  description:
    "Whether a subject was erased and whether that still applies: tombstoned, active, since, " +
    "source (api_revoke, webhook, dsr), the property, consent change or rights request behind " +
    "it, and how it was lifted. While active the subject's events are dropped (fate reason " +
    "tombstoned) and it has no profile. Tombstones cannot be listed; name the subject.",
  inputSchema: obj({ orgId: S.org, subject: S.str }, ["subject"]),
  run: (a, c) =>
    mgmt(c, `/consent/tombstones?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`),
};
