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
    "version defaults to the latest; merge keeps existing schemas instead of replacing them. " +
    "pack installs only one named pack of the vocabulary (marketplace, app_lifecycle, live_commerce or " +
    "core; an unknown name is 404 unknown_pack with the list); without it every event is installed.",
  inputSchema: obj({ orgId: S.org, version: S.str, merge: { type: "boolean" }, pack: S.str }),
  run: (a, c) =>
    mgmt(
      c,
      `/schemas/vocabulary?${orgQuery(orgOf(a, c), {
        version: opt(a, "version") ?? "v1",
        merge: a.merge === undefined ? undefined : String(a.merge),
        pack: opt(a, "pack"),
      })}`,
      { method: "POST" },
    ),
};
