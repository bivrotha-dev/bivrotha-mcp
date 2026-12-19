import { describe, expect, it, vi } from "vitest";
import { sdkVersionCheck } from "./_sdk_versions.ts";
import { tool } from "./list_sdk_versions.ts";

const row = (over: Record<string, unknown>) => ({
  sdk: "bivrotha-js",
  version: "0.4.1",
  events: 90,
  share: 0.9,
  lastSeenAt: "2026-12-19T10:00:00.000Z",
  status: "ok",
  minSupported: "0.2.0",
  recommended: "0.4.1",
  disabled: false,
  kind: "sdk",
  ...over,
});
const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});
const reply = (versions: unknown[], status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json({ windowDays: 1, versions }, { status }));

describe("list_sdk_versions (DX-56)", () => {
  it("is a read tool that asks GET /sdk-versions for the org, window and property", async () => {
    const f = reply([row({})]);
    const out = (await tool.run({ days: 7, propertyId: "p1" }, cfg(f))) as {
      versions: { sdk: string }[];
    };
    expect(tool.access).toBe("read");
    expect(out.versions[0]?.sdk).toBe("bivrotha-js");
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/sdk-versions?orgId=o1&org=o1&days=7&propertyId=p1",
    );
  });
});

describe("doctor: sdk versions check (DX-56)", () => {
  it("grades ok, warn and fail by the guidance", async () => {
    expect((await sdkVersionCheck(cfg(reply([row({})])), "o1")).status).toBe("ok");
    const warn = await sdkVersionCheck(
      cfg(reply([row({ version: "0.3.0", status: "update_recommended" })])),
      "o1",
    );
    expect(warn.status).toBe("warn");
    expect(warn.detail).toContain("bivrotha-js@0.3.0 (90.0% of events) is below the recommended");
    const low = await sdkVersionCheck(
      cfg(reply([row({ version: "0.1.0", status: "below_min_supported", share: 0.004 })])),
      "o1",
    );
    expect(low.status).toBe("fail");
    expect(low.detail).toContain("0.40%");
    expect((await sdkVersionCheck(cfg(reply([row({ status: "disabled" })])), "o1")).status).toBe(
      "fail",
    );
  });

  it("leaves source names out and skips when the route is missing", async () => {
    const src = row({ sdk: "connector-feed", version: "", kind: "source" });
    expect((await sdkVersionCheck(cfg(reply([src])), "o1")).detail).toContain("no SDK sent");
    const gone = vi.fn<typeof fetch>(async () => new Response("{}", { status: 404 }));
    expect((await sdkVersionCheck(cfg(gone), "o1")).status).toBe("skip");
  });
});
