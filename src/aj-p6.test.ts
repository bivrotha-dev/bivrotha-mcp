import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

// AJ-16, AJ-17: dwell time, exit grace, emit and the dry run of an audience write.
const UUID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
const cfg = (fetch: typeof globalThis.fetch): Config => ({
  apiUrl: "http://aj-p6",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "00000000-0000-4000-8000-000000000001",
  fetch,
});
const call = async (c: Config, name: string, args: object) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      c,
    )) ?? "null",
  );

describe("audience waits and emit (AJ-16, AJ-17)", () => {
  it("both write tools take enterAfterSecs, exitGraceSecs and emit", () => {
    for (const n of ["create_audience", "update_audience"]) {
      const t = TOOLS.find((x) => x.name === n);
      const p = (t?.inputSchema as { properties: Record<string, Record<string, unknown>> })
        ?.properties;
      expect(p.enterAfterSecs, n).toMatchObject({ type: "integer", minimum: 0, maximum: 604800 });
      expect(p.exitGraceSecs, n).toMatchObject({ type: "integer", maximum: 604800 });
      expect(p.emit?.enum, n).toEqual(["all", "none"]);
    }
  });

  it("create takes kind, both take webhook, and a list needs no definition (AJ-26, AJ-30)", () => {
    for (const n of ["create_audience", "update_audience"]) {
      const t = TOOLS.find((x) => x.name === n);
      const sc = t?.inputSchema as {
        properties: Record<string, Record<string, unknown>>;
        required: string[];
      };
      // the kind is fixed at creation: PATCH /audiences/{id} (AJ-21) has no kind to change
      if (n === "create_audience")
        expect(sc.properties.kind?.enum, n).toEqual(["dynamic", "static"]);
      else expect(sc.properties.kind, n).toBeUndefined();
      expect(sc.properties.webhook, n).toMatchObject({ type: "object" });
      expect(sc.required, n).not.toContain("definition");
    }
    for (const n of ["add_audience_members", "remove_audience_members"]) {
      expect(TOOLS.find((x) => x.name === n)?.toolset).toBe("audiences");
    }
  });

  it("update_audience dry-runs a change and sends the waits and emit in the body", async () => {
    const f = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("/agents/me")
        ? Response.json({ capabilities: { dryRun: true } })
        : Response.json(
            { dryRun: true, status: 200, wouldEnter: 40, wouldExit: 0, sizeAfter: 140 },
            { headers: { "preference-applied": "dry-run" } },
          ),
    );
    const r = await call(cfg(f), "update_audience", {
      id: UUID,
      name: "carts",
      definition: { version: 2, root: { op: "and", children: [] } },
      enterAfterSecs: 120,
      exitGraceSecs: 30,
      emit: "none",
      dryRun: true,
    });
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({ wouldEnter: 40, wouldExit: 0 });
    const [url, init] = f.mock.calls.filter(([, i]) => (i?.method ?? "GET") !== "GET")[0] ?? [];
    expect(String(url)).toMatch(/\/audiences\/.+\?.*dryRun=1/);
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      enterAfterSecs: 120,
      exitGraceSecs: 30,
      emit: "none",
    });
  });
});
