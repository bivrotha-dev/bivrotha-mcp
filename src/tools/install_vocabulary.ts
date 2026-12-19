import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "install_vocabulary",
  access: "write",
  toolset: "events",
  op: "POST /schemas/vocabulary",
  description:
    "Install the standard event vocabulary into the org's schema registry (POST /schemas/vocabulary). " +
    "version defaults to the latest; merge keeps existing schemas instead of replacing them.",
  inputSchema: obj({ orgId: S.org, version: S.str, merge: { type: "boolean" } }),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/vocabulary?${orgQuery(orgOf(a, c), {
        version: opt(a, "version"),
        merge: a.merge === undefined ? undefined : String(a.merge),
      })}`,
      { method: "POST" },
    ),
};
