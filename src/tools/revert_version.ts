import { enc, mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Kinds an org may gate behind an approval by default (CFG-8): reverting them needs the user's confirmation. */
const SENSITIVE = new Set(["consent", "handoff", "destinations", "connectors", "memberPolicy"]);

/** Group: configuration history (OP-28). */
export const tool: Tool = {
  name: "revert_version",
  access: "write",
  toolset: "config",
  op: "POST /versions/{kind}/{name}/{n}/revert",
  sensitiveWhen: (a) => SENSITIVE.has(String(a.kind)),
  preview: (a) =>
    `Put version ${String(a.version)} of ${String(a.kind)} ${String(a.id)} back: the current configuration is replaced.`,
  description:
    "Put an earlier version of a resource back (POST /versions/{kind}/{id}/{n}/revert). The old " +
    "value is written through the resource's own endpoint with your credentials, so validation, " +
    "permissions, approvals (pass approval: the id of an approved config approval when the org " +
    "requires one) and config-as-code locks apply; the revert becomes a new version. Credentials " +
    "a read hides (destination secrets) are not part of a version and keep their current value. " +
    "Find the version number with list_versions.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: S.str,
      id: S.str,
      version: { type: "integer", minimum: 1 },
      approval: { type: "string", format: "uuid" },
      confirmEnvironment: {
        type: "string",
        description: "Send prod when the resource belongs to a prod property (flags, SDK config)",
      },
      confirm: S.confirm,
    },
    ["kind", "id", "version"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/versions/${enc(str(a, "kind"))}/${enc(str(a, "id"))}/${Number(a.version)}/revert?${orgQuery(orgOf(a, c))}`,
      post({}),
      {
        ...(opt(a, "approval") ? { "x-config-approval": str(a, "approval") } : {}),
        ...(opt(a, "confirmEnvironment")
          ? { "x-confirm-environment": str(a, "confirmEnvironment") }
          : {}),
      },
    ),
};
