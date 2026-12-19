import { describe, expect, it, vi } from "vitest";
import { explainFate } from "./_fate.ts";
import { ingestLine } from "./_lib.ts";
import { fixFor, hintFor, lookupRule } from "./_rules.ts";
import { tool as doctor } from "./doctor.ts";
import { tool as explainCode } from "./explain_code.ts";
import { RULES } from "./rules.generated.ts";

const cfg = (f: typeof fetch = vi.fn<typeof fetch>()) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  fetch: f,
});

describe("the bundled rule registry (EV-35)", () => {
  it("resolves exact codes and the composite forms", () => {
    expect(lookupRule("schema:unknown_schema")).toMatchObject({
      origin: "engine",
      action: "fix_config",
      retryable: false,
    });
    expect(lookupRule("bot:ua:curl/")?.code).toBe("bot:ua:<token>");
    // the old spelling of server_only is a deprecated alias of the one code
    expect(lookupRule("identifiers_server_only")?.code).toBe("server_only");
    expect(lookupRule("bot:origin_score:0.85")?.code).toBe("bot:origin_score:<0.00-1.00>");
    expect(lookupRule("unknown_event:use_item_added")?.code).toBe("unknown_event:use_<eventName>");
    expect(lookupRule("items_1_to_100")?.kind).toBe("rule");
    expect(lookupRule("nope")).toBeUndefined();
  });
  it("gives the advice of a bare engine code, as the agent endpoints return it", () => {
    expect(hintFor("invalid_envelope")).toContain("any version");
    expect(hintFor("withdrawn")).toBe(fixFor("consent:withdrawn"));
    expect(hintFor("unknown_schema")).toBe(fixFor("schema:unknown_schema"));
    expect(hintFor("tombstoned")).toContain("erased");
    expect(hintFor("not a code")).toBeUndefined();
  });
  it("has an entry for every consent drop reason and every schema reason of the engine", () => {
    for (const c of [
      "no_consent_signal",
      "withdrawn",
      "receipt_failed",
      "notice_version_changed",
      "not_granted",
      "denied",
      "member_policy",
      "gpc",
      "tombstoned",
    ])
      expect(
        RULES.map((r) => r.code),
        c,
      ).toContain(`consent:${c}`);
    for (const c of [
      "invalid_envelope",
      "unknown_schema",
      "schema_violation",
      "unknown_fields",
      "sensitive",
      "bad_timestamp",
      "bad_identifier",
      "identity_frozen",
      "transform_failed",
    ])
      expect(
        RULES.map((r) => r.code),
        c,
      ).toContain(`schema:${c}`);
  });
});

describe("explain_code", () => {
  it("explains a known code", async () => {
    const r = (await explainCode.run({ code: "consent:no_consent_signal" }, cfg())) as Record<
      string,
      unknown
    >;
    expect(r).toMatchObject({
      known: true,
      origin: "engine",
      action: "fix_sender",
      retryable: false,
    });
    expect(String(r.fix)).toContain("Record consent");
  });
  it("accepts the bare code of an engine reason and a composite code", async () => {
    expect(await explainCode.run({ code: "unknown_schema" }, cfg())).toMatchObject({
      known: true,
      code: "schema:unknown_schema",
      asked: "unknown_schema",
      action: "fix_config",
    });
    expect(await explainCode.run({ code: "bot:ua:python-requests" }, cfg())).toMatchObject({
      known: true,
      kind: "reason",
    });
  });
  it("says action none for a code it does not know, and lists look-alikes", async () => {
    const r = (await explainCode.run({ code: "unknown_sch" }, cfg())) as {
      known: boolean;
      action: string;
      similar: { code: string }[];
    };
    expect(r).toMatchObject({ known: false, action: "none" });
    expect(r.similar.map((s) => s.code)).toContain("schema:unknown_schema");
    await expect(explainCode.run({ code: " " }, cfg())).rejects.toThrow("code is required");
  });
  it("makes no request", async () => {
    const f = vi.fn<typeof fetch>();
    await explainCode.run({ code: "uuid_v7" }, cfg(f));
    expect(f).not.toHaveBeenCalled();
  });
});

describe("explain_event reads the registry (EV-35)", () => {
  it("a dropped fate says why and what to do", () => {
    const r = explainFate({ id: "e", status: "dropped", reason: "tombstoned" });
    expect(r.why).toContain("tombstoned");
    expect(r.next).toContain("erased");
  });
  it("a schema quarantine reads the engine entry", () => {
    expect(
      explainFate({ id: "e", status: "quarantined", reason: "schema:unknown_schema" }).next,
    ).toBe(fixFor("schema:unknown_schema"));
  });
});

describe("doctor ingest line (EV-36)", () => {
  it("prints p50, p95 and what waits", () => {
    expect(
      ingestLine({
        components: { ingest: "ok" },
        ingest: { lagMsP50: 120, lagMsP95: 900, queued: 0, oldestQueuedMs: 0 },
      }),
    ).toEqual({ status: "ok", detail: "p50 0.1s, p95 0.9s over the last 5 minutes; 0 waiting" });
    expect(
      ingestLine({
        components: { ingest: "delayed" },
        ingest: { lagMsP50: null, lagMsP95: null, queued: 40, oldestQueuedMs: 125000 },
      }),
    ).toMatchObject({ status: "warn", detail: expect.stringContaining("the oldest for 125.0s") });
    expect(ingestLine({ components: { ingest: "ok" } })).toBeUndefined();
  });
  it("is a check of the doctor tool when the edge reports it, and silent when it does not", async () => {
    const reply = (status: object | null) =>
      vi.fn<typeof fetch>(async (input) => {
        const u = String(input);
        if (u === "http://e/v1/status" && status) return Response.json(status);
        return new Response("no", { status: 401 });
      });
    const f = reply({
      components: { ingest: "delayed" },
      ingest: { lagMsP50: 100, lagMsP95: 70000, queued: 3, oldestQueuedMs: 90000 },
    });
    const out = (await doctor.run({ roundTrip: false }, cfg(f))) as {
      ok: boolean;
      checks: { name: string; status: string }[];
    };
    expect(out.checks.find((c) => c.name === "ingest")).toMatchObject({ status: "warn" });
    const silent = (await doctor.run({ roundTrip: false }, cfg(reply(null)))) as {
      checks: { name: string }[];
    };
    expect(silent.checks.map((c) => c.name)).not.toContain("ingest");
  });
});
