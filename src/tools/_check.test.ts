import { describe, expect, it, vi } from "vitest";
import { settled } from "./_check.ts";
import { tool as preview } from "./preview_warehouse_model.ts";
import { tool as test } from "./test_warehouse_connection.ts";

const defined = <T>(v: T | null | undefined): T => v as T;

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o1",
  fetch: f,
  sleep: async () => {},
});
const id = "8f0c1f0e-5a43-4f5e-9d34-1a2b3c4d5e6f";

describe("settled (IN-51)", () => {
  it("returns an answer that is already done, without polling", async () => {
    const f = vi.fn<typeof fetch>();
    expect(await settled(cfg(f), "o1", { ok: true, checks: [] })).toEqual({ ok: true, checks: [] });
    expect(f).not.toHaveBeenCalled();
  });

  it("follows a 202 until the check is ok and returns its result", async () => {
    const answers = [{ status: "running" }, { status: "ok", result: { ok: true, checks: [] } }];
    const f = vi.fn<typeof fetch>(async () => Response.json(answers.shift()));
    expect(await settled(cfg(f), "o1", { checkId: id, status: "running" })).toEqual({
      ok: true,
      checks: [],
    });
    expect(String(f.mock.calls[0]?.[0])).toContain(`/api/v1/warehouse/checks/${id}`);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("raises the worker's error when the check failed", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ status: "failed", error: "no worker" }),
    );
    await expect(settled(cfg(f), "o1", { checkId: id, status: "pending" })).rejects.toThrow(
      "no worker",
    );
  });

  it("gives up with the pending check after six reads", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ status: "running" }));
    expect(await settled(cfg(f), "o1", { checkId: id, status: "running" })).toEqual({
      checkId: id,
      status: "running",
    });
    expect(f).toHaveBeenCalledTimes(6);
  });
});

describe("test_warehouse_connection and preview_warehouse_model", () => {
  it("tests a saved connection and settles the 202", async () => {
    const answers = [
      Response.json({ checkId: id, status: "running" }, { status: 202 }),
      Response.json({ status: "ok", result: { ok: true, checks: [], latencyMs: 4 } }),
    ];
    const f = vi.fn<typeof fetch>(async () => defined(answers.shift()));
    const r = await test.run({ connectionId: id, uses: ["pull"] }, cfg(f));
    expect(r).toEqual({ ok: true, checks: [], latencyMs: 4 });
    expect(String(f.mock.calls[0]?.[0])).toContain(`/warehouse/connections/${id}/test?`);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ uses: ["pull"] });
  });

  it("tests an unsaved connection by driver and secrets, and refuses an empty call", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ ok: true, checks: [], latencyMs: 1 }),
    );
    await test.run({ driver: "postgres", secrets: { dsn: "postgres://u:p@h/d" } }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toContain("/warehouse/connections/test?");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toMatchObject({ driver: "postgres" });
    await expect(test.run({}, cfg(f))).rejects.toThrow("give connectionId");
  });

  it("previews a saved model with a limit, or refuses without a model", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ columns: [], rows: [] }));
    await preview.run({ modelId: id, limit: 3 }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toContain("/warehouse/models/preview?");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ modelId: id, limit: 3 });
    await expect(preview.run({}, cfg(f))).rejects.toThrow("give modelId, or model");
  });
});
