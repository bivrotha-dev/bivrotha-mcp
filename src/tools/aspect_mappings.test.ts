import { describe, expect, it, vi } from "vitest";
import { tool as list } from "./list_aspect_mappings.ts";
import { tool as map } from "./map_aspect.ts";
import { tool as suggest } from "./suggest_aspects.ts";
import { tool as unmap } from "./unmap_aspect.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});
const reply = (body: unknown = {}, status = 200) =>
  vi.fn<typeof fetch>(async () =>
    status === 204 ? new Response(null, { status }) : Response.json(body, { status }),
  );
const sent = (f: ReturnType<typeof reply>) => {
  const [u, init] = f.mock.calls[0] as [string, RequestInit];
  return {
    url: String(u),
    method: init.method,
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  };
};

describe("aspect mapping tools (PF-52)", () => {
  it("suggest_aspects is a read tool that POSTs the event or the fields", async () => {
    const f = reply({ items: [] });
    await suggest.run({ event: "listing_created", limit: 2 }, cfg(f));
    expect(suggest.access).toBe("read");
    expect(sent(f)).toMatchObject({
      method: "POST",
      body: { event: "listing_created", limit: 2 },
    });
    expect(sent(f).url).toMatch(/^http:\/\/a\/api\/v1\/aspects\/suggest\?orgId=o1/);
  });

  it("map_aspect is a write tool that PUTs the mapping and previews what it will do", async () => {
    const f = reply({ event: "*" });
    const a = {
      event: "*",
      sourcePath: "/body/height",
      aspect: "demographics.height_cm",
      unit: "inch",
    };
    await map.run(a, cfg(f));
    expect(map.access).toBe("write");
    expect(sent(f)).toMatchObject({ method: "PUT", body: a });
    expect(sent(f).url).toMatch(/\/api\/v1\/aspects\/mappings\?/);
    expect(map.preview?.(a)).toContain("every event");
    expect(map.preview?.(a)).toContain("demographics.height_cm");
  });

  it("unmap_aspect is a sensitive tool that DELETEs by event, field and aspect", async () => {
    const f = reply(null, 204);
    await unmap.run(
      { event: "e", sourcePath: "/shipMode", aspect: "marketplace_seller.fulfilment_method" },
      cfg(f),
    );
    expect(unmap.access).toBe("sensitive");
    const s = sent(f);
    expect(s.method).toBe("DELETE");
    const q = new URL(s.url).searchParams;
    expect([q.get("event"), q.get("sourcePath"), q.get("aspect")]).toEqual([
      "e",
      "/shipMode",
      "marketplace_seller.fulfilment_method",
    ]);
  });

  it("list_aspect_mappings is a read tool that filters by event and aspect", async () => {
    const f = reply({ items: [], total: 0, nextCursor: null });
    await list.run({ event: "*", aspect: "a.b", limit: 5 }, cfg(f));
    expect(list.access).toBe("read");
    const q = new URL(sent(f).url).searchParams;
    expect([q.get("event"), q.get("aspect"), q.get("limit")]).toEqual(["*", "a.b", "5"]);
  });
});
