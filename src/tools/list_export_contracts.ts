import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (PF-111). */
export const tool: Tool = {
  name: "list_export_contracts",
  access: "read",
  toolset: "config",
  op: "GET /warehouse/exports/contracts",
  description:
    "The versioned column contract of every warehouse export dataset (GET /warehouse/exports/contracts): for each version its columns with types and nullability, whether it is current, supported or deprecated, and the sunset of a deprecated one. " +
    "An export keeps its version until it is moved with a PATCH of contractVersion; every run writes _contract.json next to its files. Pass `dataset` for one.",
  inputSchema: obj({
    orgId: S.org,
    dataset: {
      type: "string",
      enum: ["events", "profiles", "audience_membership", "consent_receipts"],
      description: "Only this dataset",
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/warehouse/exports/contracts?${orgQuery(orgOf(a, c), { dataset: opt(a, "dataset") })}`,
    ),
};
