import { describe, expect, it, vi } from "vitest";
import { LIST_ACCEPT, listPages, mgmt } from "./tools/_lib.ts";
import type { Config } from "./tools/_types.ts";

const cfg = (f: typeof fetch): Config => ({ apiUrl: "http://a", token: "t", fetch: f }) as Config;
const accept = (f: ReturnType<typeof vi.fn>, i: number) =>
  ((f.mock.calls[i] as [string, RequestInit])[1].headers as Record<string, string>).accept;

describe("list envelope (DX-87)", () => {
  it("a management GET asks for the envelope, a write does not", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await mgmt(cfg(f), "/flags");
    await mgmt(cfg(f), "/flags", { method: "POST", body: "{}" });
    expect(accept(f, 0)).toBe(LIST_ACCEPT);
    expect(accept(f, 1)).toBeUndefined();
  });

  it("listPages reads every page of an envelope", async () => {
    const pages = [
      { items: [1], total: 2, nextCursor: "c" },
      { items: [2], total: 2, nextCursor: null },
    ];
    const f = vi.fn<typeof fetch>(async () => Response.json(pages.shift()));
    const out = await listPages(cfg(f), "/flags", new URLSearchParams(), true);
    expect(out).toEqual({ items: [1, 2], total: 2, complete: true });
  });
});
