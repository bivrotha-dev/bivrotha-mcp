import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "list_export_schemas", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );

const body = {
  datasets: {
    events: { version: 1, columns: [{ name: "event_id" }], key: ["event_id"], state: false },
    profiles: { version: 1, columns: [{ name: "profile_id" }], key: ["profile_id"], state: true },
  },
};

describe("list_export_schemas (IN-53)", () => {
  it("reads GET /warehouse/exports/schemas and can narrow to one dataset", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json(body));
    const all = await rpc({}, f);
    expect(all.result.isError).toBeFalsy();
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe(
      "/api/v1/warehouse/exports/schemas",
    );
    expect(Object.keys(JSON.parse(all.result.content[0].text).datasets)).toEqual([
      "events",
      "profiles",
    ]);
    const one = await rpc({ dataset: "profiles" }, f);
    expect(Object.keys(JSON.parse(one.result.content[0].text).datasets)).toEqual(["profiles"]);
    expect((await rpc({ dataset: "nope" }, f)).result.isError).toBe(true);
  });
});
