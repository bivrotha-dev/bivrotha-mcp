import { describe, expect, it } from "vitest";
import whole from "../testdata/conformance.json" with { type: "json" };
import { OUTPUTS, PARTIAL } from "./outputs.generated.ts";
import {
  type Config,
  handleLine,
  outputSchemaOf,
  TOOLS,
  TOOLSETS,
  visibleTools,
} from "./server.ts";

type Ex = {
  request: { query?: Record<string, unknown> } & Record<string, unknown>;
  status: number;
  response: unknown;
};
type Case = {
  name: string;
  call: Record<string, unknown> & { op: string };
  exchanges: Ex[];
  result?: unknown;
  error?: { status: number; code: string; requiredPlan?: string; feature?: string };
};

/** Conformance op -> [tool, arguments]; `items` unwraps the all: true envelope to the item list. */
function tool(c: Case["call"]): [string, Record<string, unknown>, boolean?] {
  const { op, ...a } = c;
  switch (op) {
    case "aspects.list":
      return ["list_aspects", a];
    case "aspects.all":
      return ["list_aspects", { ...a, all: true }, true];
    case "aspects.search":
      return ["search_aspects", a];
    case "aspects.changes":
      return ["list_aspect_changes", a];
    case "aspects.allChanges":
      return ["list_aspect_changes", { ...a, all: true }, true];
    case "aspects.get":
      return ["get_aspect", a];
    case "aspects.custom.put":
      return ["put_custom_aspect", { key: a.key, ...(a.aspect as object) }];
    case "aspects.question":
      return ["aspect_question", a];
    case "aspects.proposals.create":
      return ["propose_aspect_change", a.proposal as Record<string, unknown>];
    case "aspects.setOverride":
      // the cases never touch purposes/explicitConsent, so no confirmation is involved
      return ["override_aspect", { key: a.key, ...(a.override as object) }];
    case "taxonomy.propose":
      return ["propose_taxonomy_nodes", a];
    case "taxonomy.proposals":
      return ["list_taxonomy_proposals", a];
    case "mappings.suggestions":
      return ["suggest_mappings", a];
    case "taxonomy.proposal":
      return ["list_taxonomy_proposals", a];
    case "aspects.clearOverride":
      return ["clear_aspect_override", a];
    case "paginate":
      return ["list_all", { ...a, all: true }, true];
    case "billing":
      return ["billing_summary", {}];
    case "vocabulary.install":
      return ["install_vocabulary", a];
    case "identity.contacts.list":
      return ["list_identity_contacts", a];
    case "identity.contacts.remove":
      return ["remove_identity_contact", { ...a }];
    case "readiness.get":
      return ["get_readiness", { propertyId: a.id }];
    case "audit.list":
      return ["list_audit", a];
    case "audit.actions":
      return ["list_audit_actions", a];
    case "webhooks.replay":
      return ["replay_webhooks", { webhookId: a.id, afterSeq: a.afterSeq, limit: a.limit }];
    case "operatorAccess.list":
      return ["operator_access_list", a];
    case "operatorAccess.approve":
    case "operatorAccess.deny":
    case "operatorAccess.revoke":
      return [`operator_access_${op.split(".")[1]}`, { id: a.id }];
    case "properties.reset":
      return ["reset_property", { propertyId: a.id, confirm: a.confirm }];
    case "properties.seed":
      return ["seed_property", { propertyId: a.id, profiles: a.profiles, days: a.days }];
    case "properties.seedStatus":
      return ["get_property_job", { propertyId: a.id }];
    case "properties.delete":
      return ["delete_property", { propertyId: a.id }];
    case "properties.purge":
      return ["purge_property", { propertyId: a.id }];
    case "properties.restore":
      return ["restore_property", { propertyId: a.id }];
    case "tombstone.get":
      return ["get_tombstone", a];
    case "tombstone.lift":
      return ["lift_tombstone", a];
    case "preferences.setBatch":
      return ["set_preferences_batch", a];
    case "profile.stateRules.get":
      return ["get_profile_state_rules", a];
    case "profile.stateRules.set":
      return ["put_profile_state_rules", a];
    case "profile.stateRules.clear":
      return ["clear_profile_state_rules", a];
    case "dsr.exportLink":
      return ["dsr_export_link", { ...a }];
    case "dsr.bulk":
      return ["dsr_bulk", { ...a }];
    case "dsr.bulkStatus":
      return ["dsr_bulk_status", a];
    case "dsr.create":
      return ["create_dsr", { ...a }];
    case "dsr.jurisdictions":
      return ["dsr_jurisdictions", a];
    case "dsr.decide":
      return ["decide_dsr", { ...a }];
    case "dsr.extend":
      return ["extend_dsr", a];
    case "rights.getPolicy":
      return ["get_rights_policy", a];
    case "rights.putPolicy":
      return ["put_rights_policy", a];
    case "rights.decide":
      return ["decide_rights_case", { ...a }];
    case "sensitiveTerms.get":
      return ["get_sensitive_terms", a];
    case "eventSensitiveTerms.get":
      return ["list_sensitive_terms", a];
    case "sensitivity.checkBatch":
      return ["check_sensitivity", a];
    case "catalogSensitivity.get":
      return ["get_catalog_sensitivity", a];
    case "catalogs.complements.get":
      return ["get_catalog_complements", a];
    case "catalogs.complements.put":
      return ["set_catalog_complements", a];
    case "schemaSettings.put":
      return ["put_schema_settings", a];
    case "limits.get":
      return ["get_org_limits", a];
    case "limits.requestIncrease":
      return ["request_limit_increase", a];
    case "limits.increaseRequests":
      return ["list_limit_increase_requests", a];
    case "properties.create":
      return ["register_property", a];
    case "aspects.sizeConversions":
      return ["get_size_conversions", a];
    case "aspects.types":
      return ["list_aspect_types", a];
    case "aspects.setDomain":
      return ["set_aspect_domain", a];
    case "aspects.clearDomain":
      return ["clear_aspect_domain", a];
    case "aspects.collisions":
      return ["list_aspect_collisions", a];
    case "connectors.backfill":
      return [
        "connectors_backfill",
        { connector: a.connector, sourceKey: a.sourceKey, ...(a.body as object) },
      ];
    case "connectors.backfillStatus":
      return ["connectors_backfill_status", a];
    case "connectors.test":
      return [
        "test_connector_source",
        { connector: a.connector, sourceKey: a.sourceKey, ...(a.body as object) },
      ];
    case "connectors.stats":
      return ["connector_source_stats", a];
    case "profileChangeSettings.get":
      return ["get_profile_change_settings", a];
    case "profileChangeSettings.set":
      return ["set_profile_change_settings", a];
    case "support.report":
      return ["report_problem", a];
    case "support.get":
      return ["get_support_ticket", a];
    case "billing.sla":
      return ["get_sla", a];
    case "billing.claimSla":
      return ["claim_sla", { ...a }];
    case "status.probes":
      return ["get_probe_windows", a];
    case "requests.list":
      return ["requests_search", a];
    case "requests.stats":
      return ["requests_stats", a];
    case "logDrains.create":
      return ["log_drain_create", { ...a }];
    case "logDrains.test":
      return ["log_drain_test", a];
    case "logDrains.update":
      return ["log_drain_update", a];
    case "interests.aliases.set":
      return ["set_interest_alias", a];
    case "interests.aliases.list":
      return ["list_interest_aliases", a];
    case "interests.aliases.remove":
      return ["remove_interest_alias", a];
    case "interests.aliases.apply":
      return ["apply_interest_aliases", a];
    case "interests.aliases.applyState":
      return ["get_interest_alias_apply", a];
    case "interests.normalize":
      return ["normalize_interest_values", a];
    case "profiles.export":
      return ["export_profiles", a];
    // the typed SDKs take a Date and send its canonical text; the tools pass the text through
    case "profiles.at":
      return ["lookup_profile", { ...a, at: new Date(String(a.at)).toISOString() }];
    case "profiles.lookupAt":
      return ["lookup_profiles_at", { ...a, at: new Date(String(a.at)).toISOString() }];
    case "integration.verify":
      return ["verify_integration", { ...a }];
    case "regionMoves.plan":
      return ["region_move_plan", a];
    case "sandbox.seed":
      return ["seed_sandbox", a];
    case "sandbox.clear":
      return ["clear_sandbox", a];
    case "legal.networkAgreement":
      return ["network_agreement_status", a];
    case "network.report":
      return ["network_report", { ...(a.subject as object), reason: a.reason }];
    case "network.reports":
      return ["network_reports", a];
    case "market.activate":
      return ["license_activate", a];
    case "market.exportLicense":
      return ["license_export", a];
    case "market.insight":
      return ["license_insight", a];
    case "market.deliveries":
      return ["license_deliveries", a];
    case "market.listingLicenses":
      return ["listing_licenses", a];
    case "market.ledger":
      return ["market_ledger", a];
    case "market.statements":
      return ["market_statements", a];
    case "billing.portal":
      return ["get_billing_portal", a];
    case "billing.estimate":
      return ["estimate_cost", a];
    case "billing.usageExport":
      return ["get_usage_export", a];
    case "requests.deprecated":
      return ["list_requests", { ...a, deprecated: true }];
    case "alertKinds.list":
      return ["alert_kinds_list", a];
    case "logDrains.replay":
      return ["replay_audit_stream", a];
    case "moves.accept":
      return ["accept_property_move", { ...a, decision: "accept", confirm: true }];
    case "properties.regionMove":
      return ["move_property_region", { ...a, propertyId: a.id, confirm: true }];
    case "orgs.regionMigrationReport":
      return ["region_migration_report", a];
    case "properties.promote":
      return ["promote_property", { ...a, propertyId: a.id }];
    case "propertyGroups.create":
      return ["property_group_create", a];
    case "propertyGroups.update":
      return ["property_group_update", a];
    case "interests.settings.get":
      return ["get_interest_settings", a];
    case "interests.settings.set":
      return ["set_interest_settings", a];
    case "aspects.usage":
      return ["aspect_usage", a];
    case "aspects.suggest":
      return ["suggest_aspects", a.req as Record<string, unknown>];
    case "aspects.setMapping":
      return ["map_aspect", a.mapping as Record<string, unknown>];
    case "aspects.coverage":
      return ["aspect_coverage", a];
    case "computedTraits.update":
      return ["put_computed_trait", a];
    case "predictions.create":
      return ["create_prediction", a.model as Record<string, unknown>];
    case "recommend.bulk.create":
      return ["recommend_bulk_create", a];
    case "recommend.bulk.get":
      return ["recommend_bulk_status", { runId: a.id }];
  }
  throw new Error(`unmapped op ${op}`);
}

/** Ops the MCP server leaves out on purpose, and why (the other SDKs and the CLI have them). */
const NOT_ON_MCP: Record<string, string> = {
  // list_member_tokens points at `bivrotha users revoke-token`; removing a member is not an agent action
  "members.tokens": "ending a token is CLI only",
  "members.remove": "removing a member is CLI only",
  // export_profiles returns one page and `next` (PF-110, PF-118); a walk is the CLI's
  "profiles.export": "one page per call",
  // set_catalog_complements deletes a category with a null in merge mode (RC-63), so it has no delete tool
  "catalogs.complements.delete": "set_catalog_complements with mode merge and null deletes",
  // the tool and the case write different resources (a later package), or send different bodies
  "profileChangeSettings.set":
    "set_profile_change_settings writes /profiles/changes/settings; the case is PUT /profiles/change-settings",
  // no tool sends these calls; the typed SDKs and the CLI do
  "regionMoves.cancel": "region_move_status reads a move; cancelling one is not a tool",
  "legal.signNetworkAgreement": "signing the agreement is a person's act",
  "audiences.update": "update_audience is PATCH; the case is the PUT replace",
  "billing.profile": "no billing profile tool (get_billing_identity reads another resource)",
  "billing.setProfile": "no billing profile tool",
  "billing.changePlan": "preview_plan_change is a dry run; a plan change is not a tool",
  "properties.move": "move_property is a dry run unless asked and always sends dryRun",
  "propertyGroups.properties": "property_groups_list lists the groups, not their members",
  "aspects.scanUsage": "no tool starts a usage scan",
  "aspects.refreshCoverage": "no tool queues a coverage refresh",
  "orgs.get": "no tool reads one org",
  "orgs.update": "update_org does not take environmentIsolation",
  "recommend.bulk.list": "recommend_bulk_status lists without a limit",
  "recommend.bulk.cancel": "no tool cancels a bulk run",
  "recommend.bulk.download": "the result link is opened by the client, not a tool",
};

describe("shared conformance suite: management (MCP)", () => {
  for (const c of (whole as unknown as { management: { cases: Case[] } }).management.cases) {
    (NOT_ON_MCP[c.call.op] ? it.skip : it)(c.name, async () => {
      const seen: unknown[] = [];
      const queue = [...c.exchanges];
      const f: typeof fetch = async (u, init) => {
        const url = new URL(String(u));
        const ex = queue.shift();
        // every tool sends the org both ways (orgId and org); a case that names orgId in its query keeps it
        url.searchParams.delete("org");
        if (!ex?.request.query?.orgId) url.searchParams.delete("orgId");
        seen.push({
          method: init?.method ?? "GET",
          path: url.pathname,
          query: Object.fromEntries(url.searchParams),
          ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}),
        });
        const body = ex?.response == null ? null : JSON.stringify(ex.response);
        return new Response(body, { status: ex?.status ?? 500 });
      };
      const cfg: Config = { apiUrl: "https://app", edgeUrl: "https://e", token: "t", orgId: "o" };
      const [name, args, items] = tool(c.call);
      const send = async (a: Record<string, unknown>) =>
        JSON.parse(
          (await handleLine(
            JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "tools/call",
              params: { name, arguments: a },
            }),
            { ...cfg, fetch: f },
          )) ?? "null",
        );
      let res = await send(args);
      const first = res.result.isError ? undefined : res.result.content[0].text;
      if (seen.length === 0 && first?.includes("confirmationToken")) {
        // a sensitive tool answers with a single-use token first; nothing is sent until it comes back
        const confirmationToken = JSON.parse(first).confirmationToken;
        res = await send({ ...args, confirmationToken });
      }
      expect(seen).toEqual(c.exchanges.map((x) => ({ query: {}, ...x.request })));
      const txt: string = res.result.content[0].text;
      if (c.error) {
        expect(res.result.isError).toBe(true);
        expect(txt).toContain(`HTTP ${c.error.status}: ${c.error.code}`);
        for (const v of [c.error.requiredPlan, c.error.feature]) if (v) expect(txt).toContain(v);
        return;
      }
      expect(res.result.isError).toBeFalsy();
      const out = JSON.parse(txt);
      const got = items ? out.items : out;
      // limits.get: the typed SDKs project the answer onto the fields they model; the tool returns it whole
      if (c.call.op === "limits.get") expect(got).toMatchObject(c.result as object);
      else expect(got).toEqual(c.result ?? null);
    });
  }
});

type ToolInputCase = {
  name: string;
  tool: string;
  schema: string;
  properties: string[];
  required: string[];
  extra: string[];
};

// EV-12: a tool that sends its arguments as an edge request body takes what the edge schema takes.
describe("shared conformance suite: tool inputs", () => {
  for (const c of (whole as unknown as { toolInputs: { cases: ToolInputCase[] } }).toolInputs
    .cases) {
    it(c.name, () => {
      const t = TOOLS.find((x) => x.name === c.tool);
      expect(t).toBeDefined();
      const input = t?.inputSchema as { properties: Record<string, unknown>; required?: string[] };
      const own = (k: string) => !c.extra.includes(k);
      expect(Object.keys(input.properties).filter(own).sort()).toEqual([...c.properties].sort());
      expect((input.required ?? []).filter(own)).toEqual(expect.arrayContaining(c.required));
    });
  }
});

// DX-75, DX-76: every tool is in a toolset and has a result schema, from its OpenAPI operation
// (generated, outputs.generated.ts) or written by hand (tools/_outputs.ts).
describe("shared conformance suite: tool metadata", () => {
  // MK-97: the tool-count snapshot. A store tool is served to a group token only, so the count of
  // an organisation connection is the registry less the group-only tools, and every group tool names its scope.
  it("group-only tools are never listed outside group mode, and each names its scope", () => {
    const own = visibleTools({
      apiUrl: "http://a",
      edgeUrl: "http://e",
      token: "t",
      orgId: "o1",
    } satisfies Config);
    // no edge key here, so the tools that call the edge are left out too
    expect(own).toHaveLength(TOOLS.filter((t) => !t.groupOnly && !t.edge).length);
    expect(own.filter((t) => t.groupOnly).map((t) => t.name)).toEqual([]);
    expect(TOOLS.filter((t) => t.groupOnly && !t.group).map((t) => t.name)).toEqual([]);
    expect(TOOLS.filter((t) => t.groupOnly && !t.groupScope).map((t) => t.name)).toEqual([]);
  });
  it("every tool has a toolset", () => {
    expect(
      TOOLS.filter((t) => !t.toolset || !TOOLSETS.includes(t.toolset)).map((t) => t.name),
    ).toEqual([]);
  });
  it("every tool has an operation or a result schema, never both", () => {
    expect(TOOLS.filter((t) => !t.op && !t.output).map((t) => t.name)).toEqual([]);
    expect(TOOLS.filter((t) => t.op && t.output).map((t) => t.name)).toEqual([]);
  });
  it("a tool with an operation has its generated schema once the management operations are in", () => {
    const names = new Set(TOOLS.map((t) => t.name));
    expect(Object.keys(OUTPUTS).filter((n) => !names.has(n))).toEqual([]);
    if (!PARTIAL)
      expect(TOOLS.filter((t) => t.op && !OUTPUTS[t.name]).map((t) => t.name)).toEqual([]);
  });
  it("every outputSchema is an object schema", () => {
    for (const t of TOOLS) expect(outputSchemaOf(t).type, t.name).toBe("object");
  });
});
