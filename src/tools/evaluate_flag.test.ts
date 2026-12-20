import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { handleLine } from "../server.ts";
import { evaluateFlag, type FlagCtx, type FlagDoc } from "./_flag_eval.ts";

interface Vectors {
  flags: FlagDoc[];
  cases: { name: string; flag: string; ctx: FlagCtx; expect: unknown }[];
  v3: { flags: FlagDoc[]; cases: { name: string; flag: string; ctx: FlagCtx; expect: unknown }[] };
  v5: { flags: FlagDoc[]; cases: { name: string; flag: string; ctx: FlagCtx; expect: unknown }[] };
}
const v = JSON.parse(readFileSync("testdata/flags-v2-vectors.json", "utf8")) as Vectors;

describe("evaluate_flag evaluator (shared vectors)", () => {
  for (const [label, set] of [
    ["v2", v],
    ["v3", v.v3],
    ["v5 (prerequisites, exclusion)", v.v5],
  ] as const)
    it.each(set.cases)(`${label}: $name`, (c) => {
      const f = set.flags.find((x) => x.key === c.flag) as FlagDoc;
      expect(evaluateFlag(f, c.ctx, set.flags)).toEqual(c.expect);
    });
});

describe("evaluate_flag tool", () => {
  it("looks the subject up, reads their consent and answers the variant", async () => {
    const flag: FlagDoc = {
      key: "release",
      enabled: true,
      default_variant: "off",
      purpose: "necessary",
      variants: [{ key: "on", weight: 1 }],
    };
    const calls: string[] = [];
    const fetch = (async (url: string) => {
      calls.push(url);
      const body = url.includes("/v1/consent/")
        ? { subject: "u1", found: false, purposes: [], receipts: [] }
        : { flags: [flag], segments: ["s1"], bucketId: "first-1" };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as unknown as typeof globalThis.fetch;
    const out = await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "evaluate_flag", arguments: { key: "release", subject: "u1" } },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", apiKey: "bvk_x", propertyId: "p", fetch },
    );
    const text = (JSON.parse(out ?? "{}") as { result: { content: { text: string }[] } }).result
      .content[0]?.text;
    expect(JSON.parse(text ?? "{}")).toMatchObject({
      found: true,
      variant: "on",
      wouldExpose: true,
      purpose: "necessary",
      personalizationConsent: false,
      segments: ["s1"],
      bucketId: "first-1",
    });
    expect(calls.some((u) => u.includes("/v1/flags?subject=u1"))).toBe(true);
  });
});
