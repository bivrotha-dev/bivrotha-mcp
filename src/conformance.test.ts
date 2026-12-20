import { describe, expect, it } from "vitest";
import whole from "../../conformance.json" with { type: "json" };
import { OUTPUTS, PARTIAL } from "./outputs.generated.ts";
import { type Config, handleLine, outputSchemaOf, TOOLS, TOOLSETS, visibleTools } from "./server.ts";

type Ex = { request: Record<string, unknown>; status: number; response: unknown };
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
      return ["remove_identity_contact", { ...a, confirm: true }];
    case "readiness.get":
      return ["get_readiness", { propertyId: a.id }];
    case "audit.list":
      return ["list_audit", a];
    case "audit.actions":
      return ["list_audit_actions", a];
    case "webhooks.replay":
      return [
        "replay_webhooks",
        { webhookId: a.id, afterSeq: a.afterSeq, limit: a.limit, confirm: true },
      ];
    case "operatorAccess.list":
      return ["operator_access_list", a];
    case "operatorAccess.approve":
    case "operatorAccess.deny":
    case "operatorAccess.revoke":
      return [`operator_access_${op.split(".")[1]}`, { id: a.id, confirm: true }];
    case "properties.reset":
      return ["reset_property", { propertyId: a.id, confirm: a.confirm }];
    case "properties.seed":
      return ["seed_property", { propertyId: a.id, profiles: a.profiles, days: a.days }];
    case "properties.seedStatus":
      return ["get_property_job", { propertyId: a.id }];
    case "properties.delete":
      return ["delete_property", { propertyId: a.id, confirm: true }];
    case "properties.purge":
      return ["purge_property", { propertyId: a.id, confirm: true }];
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
    case "integration.verify":
      return ["verify_integration", { ...a, confirm: true }];
  }
  throw new Error(`unmapped op ${op}`);
}

describe("shared conformance suite: management (MCP)", () => {
  for (const c of (whole as unknown as { management: { cases: Case[] } }).management.cases) {
    it(c.name, async () => {
      const seen: unknown[] = [];
      const queue = [...c.exchanges];
      const f: typeof fetch = async (u, init) => {
        const url = new URL(String(u));
        // every tool sends the org both ways (orgId and org); not part of the shared cases
        url.searchParams.delete("org");
        url.searchParams.delete("orgId");
        const ex = queue.shift();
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
      if (name === "lift_tombstone" || name === "reset_property") {
        // a sensitive tool answers with a single-use token first; nothing is sent until it comes back
        expect(seen).toEqual([]);
        const confirmationToken = JSON.parse(res.result.content[0].text).confirmationToken;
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
      expect(items ? out.items : out).toEqual(c.result ?? null);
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
    const own = visibleTools({ apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" } satisfies Config);
    expect(own).toHaveLength(TOOLS.filter((t) => !t.groupOnly).length);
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
