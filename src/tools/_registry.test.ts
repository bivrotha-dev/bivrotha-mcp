import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isTool, render, toolFiles } from "../../scripts/gen-tools.mjs";
import { handleLine, TOOLS } from "../server.ts";

/** The tool names before the one-file-per-tool split; a tool added later is appended here. */
const NAMES = [
  "alias_identities_batch",
  "alias_identity",
  "apply_mapping_suggestions",
  "batch",
  "billing_summary",
  "bind_audience_destination",
  "catalog_feeds",
  "changelog",
  "claim_sla",
  "clear_aspect_override",
  "clear_catalog_vectors",
  "clear_preferences",
  "consent_change_status",
  "consent_status",
  "create_audience",
  "create_destination",
  "create_key",
  "create_source",
  "delete_events",
  "delete_group",
  "delete_source",
  "doctor",
  "draft_audience",
  "dry_run_event",
  "evaluate_flag",
  "event_exclude",
  "event_fate",
  "event_id_from",
  "events_counts",
  "experiment_results",
  "explain_code",
  "explain_event",
  "find_by_labels",
  "get_aspect",
  "get_billing_identity",
  "get_consent_keys",
  "get_consent_settings",
  "get_event_fates",
  "get_event_policy",
  "get_features",
  "get_group",
  "get_job",
  "get_labels",
  "get_prediction_score",
  "get_preferences",
  "get_probe_windows",
  "get_profile_panel",
  "get_profile_panel_layout",
  "get_readiness",
  "get_recommend_settings",
  "get_sensitive_terms",
  "get_sla",
  "get_slo_history",
  "get_tombstone",
  "get_vault_key",
  "install_vocabulary",
  "known_issues",
  "lift_tombstone",
  "list_all",
  "list_aspect_changes",
  "list_aspects",
  "list_audience_drafts",
  "list_audit",
  "list_audit_actions",
  "list_audiences",
  "list_catalog_items",
  "list_deprecations",
  "list_destinations",
  "list_events",
  "list_flags",
  "list_groups",
  "list_identity_contacts",
  "list_identity_kinds",
  "list_invoices",
  "list_jobs",
  "list_keys",
  "list_orgs",
  "list_properties",
  "list_refunds",
  "list_schema_settings",
  "list_schemas",
  "list_sources",
  "list_webhook_event_types",
  "list_taxonomy",
  "list_taxonomy_proposals",
  "lookalike_backtest",
  "lookalike_query",
  "lookalike_score",
  "lookalike_seeds",
  "lookup_profile",
  "mapping_coverage",
  "override_aspect",
  "preview_audience",
  "propose_taxonomy_nodes",
  "profile_changes",
  "put_catalog",
  "put_consent_keys",
  "put_group",
  "put_identity_kind",
  "put_schema",
  "put_schema_settings",
  "query_analytics",
  "recent_events",
  "recommend",
  "recommend_evaluation_get",
  "recommend_evaluation_start",
  "recommend_strategies",
  "redeliver_webhook",
  "refund_event",
  "register_property",
  "remove_identity_contact",
  "remove_trait",
  "replace_catalog_items",
  "replay_webhooks",
  "report_docs_problem",
  "retention_preview",
  "retention_stores_get",
  "retention_stores_set",
  "revenue_report",
  "revoke_key",
  "rotate_destination_secret",
  "rotate_key",
  "rotate_source",
  "save_flag",
  "schema_impact",
  "schema_violations",
  "score_catalog_items",
  "sdk_status",
  "send_test_event",
  "set_consent_category_map",
  "set_consent_settings",
  "set_event_policy",
  "set_labels",
  "set_preferences",
  "set_preferences_batch",
  "set_profile_panel_layout",
  "set_recommend_settings",
  "source_stats",
  "suggest_mappings",
  "test_consent_webhook",
  "trait_history",
  "update_audience",
  "update_destination",
  "update_key",
  "update_org",
  "update_property",
  "update_source",
  "upsert_catalog_items",
  "verify_integration",
  "visitor_token_revoke",
  "webhook_rotate_secret",
  "whoami",
];

describe("tool registry (one file per tool)", () => {
  it("lists the same tool names as before the split", async () => {
    expect(TOOLS.map((t) => t.name).sort()).toEqual(NAMES);
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", apiKey: "bvk_x", propertyId: "p" },
    );
    const listed = (JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } }).result
      .tools;
    expect(listed.map((t) => t.name).sort()).toEqual(NAMES);
  });

  it("every tool file is named after its tool and the index is up to date", () => {
    const files = toolFiles("src/tools");
    expect(files).toEqual(TOOLS.map((t) => t.name));
    expect(readFileSync("src/tools/index.generated.ts", "utf8")).toBe(render(files));
  });

  it("a new file exporting `tool` is listed by the generator with no edit to server.ts", () => {
    const src =
      'import type { Tool } from "../server.ts";\nexport const tool: Tool = {} as Tool;\n';
    expect(isTool("x-y.ts", src)).toBe(true);
    // helpers, tests, the index itself and files without the export are not tools
    for (const f of ["_lib.ts", "x.test.ts", "index.generated.ts", "x.json"])
      expect(isTool(f, src), f).toBe(false);
    expect(isTool("helper.ts", "export const other = 1;\n")).toBe(false);
    const text = render(["b", "x-y"]);
    expect(text).toContain('import { tool as x_y } from "./x-y.ts";');
    expect(text).toContain("export const TOOLS: Tool[] = [\n  b,\n  x_y,\n];");
  });
});
