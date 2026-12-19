import { describe, expect, it } from "vitest";
import { handleLine, TOOLS } from "./server.ts";
import { TOOL_SINCE } from "./tools-since.ts";

const config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t" };

describe("DX-101: every tool says which release added it", () => {
  it("has a release for each tool, and none for a tool that does not exist", () => {
    const names = new Set(TOOLS.map((t) => t.name));
    expect(TOOLS.filter((t) => !TOOL_SINCE[t.name]).map((t) => t.name)).toEqual([]);
    expect(Object.keys(TOOL_SINCE).filter((n) => !names.has(n))).toEqual([]);
    for (const v of Object.values(TOOL_SINCE)) expect(v).toMatch(/^(\d+\.\d+\.\d+.*|unreleased)$/);
  });
  it("publishes it in the annotations of tools/list", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      config,
    );
    const tools = JSON.parse(out ?? "null").result.tools as {
      name: string;
      annotations: { since?: string };
    }[];
    expect(tools.length).toBeGreaterThan(0);
    for (const t of tools) expect(t.annotations.since).toBe(TOOL_SINCE[t.name]);
  });
});
