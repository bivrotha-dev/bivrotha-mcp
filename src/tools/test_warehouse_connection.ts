import { settled } from "./_check.ts";
import { enc, mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

const strings = { type: "object", additionalProperties: { type: "string" } };

/** Group: warehouse (docs/reference/warehouse-models). */
export const tool: Tool = {
  name: "test_warehouse_connection",
  access: "write",
  toolset: "config",
  output: OUT.test_warehouse_connection,
  openWorld: true,
  description:
    "Test a warehouse connection with the warehouse worker, which connects the way a sync or export would. Give connectionId for a saved connection, or driver, config and secrets for one that is not saved yet (the secrets are used once and never returned). Answers ok and the steps resolve, bastion (first, for a connection through an SSH bastion), tls, auth, pull_select (SELECT 1) and, for export sinks, export_write and export_delete (a probe file is written and removed; a table sink gets one row inserted and deleted), each with a plain message and the missing grant when there is one. At most 10 tests a minute per org.",
  inputSchema: obj({
    orgId: S.org,
    connectionId: { ...S.uuid, description: "A saved connection to test" },
    driver: {
      type: "string",
      description: "Unsaved connection: the driver id, as in the warehouse connection reference",
    },
    config: {
      ...strings,
      description: "Unsaved connection: non-secret settings (bucket, table ...)",
    },
    secrets: { ...strings, description: "Unsaved connection: dsn, or the sink keys" },
    uses: {
      type: "array",
      items: { type: "string", enum: ["pull", "export"] },
      description: "What to test; default everything the connection can do",
    },
  }),
  run: async (a, c) => {
    const org = orgOf(a, c);
    const uses = Array.isArray(a.uses) ? a.uses : undefined;
    if (typeof a.connectionId === "string" && a.connectionId)
      return settled(
        c,
        org,
        await mgmt(
          c,
          `/warehouse/connections/${enc(a.connectionId)}/test?${orgQuery(org)}`,
          post(uses ? { uses } : {}),
        ),
      );
    if (typeof a.driver !== "string" || !a.secrets)
      throw new Error("give connectionId, or driver and secrets");
    const body = { driver: a.driver, config: a.config ?? {}, secrets: a.secrets, uses };
    return settled(
      c,
      org,
      await mgmt(c, `/warehouse/connections/test?${orgQuery(org)}`, post(body)),
    );
  },
};
