import { describe, expect, it } from "vitest";
import { tool as erase } from "./erase_group.ts";
import { tool as exportGroup } from "./export_group.ts";

const FILE =
  '{"manifest":{"format":"bivrotha.group-export.v1","groupId":"store-9"}}\n' +
  '{"table":"events","row":{"event_id":"e1"}}\n{"table":"events","row":{"event_id":"e2"}}\n' +
  '{"table":"profile_groups","row":{}}\n{"done":true,"counts":{"events":2},"sha256":"x"}\n';
const seen: { url: string; method?: string | undefined; body?: unknown }[] = [];
const cfg = (text: string) => ({
  apiUrl: "https://app",
  edgeUrl: "https://edge",
  token: "t",
  orgId: "o1",
  fetch: (async (url: string, init?: RequestInit) => {
    seen.push({
      url,
      method: init?.method,
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
    return new Response(text, { status: 200 });
  }) as unknown as typeof fetch,
});

describe("export_group and erase_group (MK-13)", () => {
  it("counts the rows per table and says the file is complete, without returning the rows", async () => {
    const r = (await exportGroup.run({ group: "store-9", subject: "account:42" }, cfg(FILE))) as {
      complete: boolean;
      counts: Record<string, number>;
    };
    expect(r.complete).toBe(true);
    expect(r.counts).toEqual({ events: 2, profile_groups: 1 });
    expect(JSON.stringify(r)).not.toContain("e1");
    expect(seen.at(-1)?.url).toContain(
      "/api/v1/profiles/groups/export?orgId=o1&group=store-9&subject=account%3A42",
    );
  });

  it("reports a cut-short file as incomplete", async () => {
    const cut = cfg('{"manifest":{}}\n{"table":"events","row":{}}\n');
    const r = (await exportGroup.run({ group: "g" }, cut)) as { complete: boolean };
    expect(r.complete).toBe(false);
  });

  it("is a sensitive delete request with the group, and the person when given", async () => {
    expect(erase.access).toBe("sensitive");
    await erase.run({ group: "store-9" }, cfg("{}"));
    expect(seen.at(-1)).toMatchObject({
      method: "POST",
      body: { orgId: "o1", kind: "delete", group: "store-9" },
    });
    await erase.run({ group: "store-9", subject: "account:42" }, cfg("{}"));
    expect(seen.at(-1)?.body).toMatchObject({ group: "store-9", subject: "account:42" });
  });
});
