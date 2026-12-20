import { describe, expect, it, vi } from "vitest";
import { profileLimitsCheck } from "./_profile_limits.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});
const reply = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json(body, { status }));

describe("doctor: profile limits check (PF-112)", () => {
  it("is ok with nobody at a limit and asks Data health for the property", async () => {
    const f = reply({ profileLimits: { subjects: 0, byLimit: [], recent: [] } });
    const r = await profileLimitsCheck({ propertyId: "p1" }, cfg(f), "o1");
    expect(r.status).toBe("ok");
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/data-health?orgId=o1&org=o1&propertyId=p1",
    );
  });

  it("warns with the count, the limits and the newest subjects", async () => {
    const r = await profileLimitsCheck(
      {},
      cfg(
        reply({
          profileLimits: {
            subjects: 2,
            byLimit: [{ limit: "traits_per_profile", subjects: 2 }],
            recent: [
              { subject: "acc_1", limits: ["traits_per_profile"], since: "2026-12-19T10:00:00Z" },
            ],
          },
        }),
      ),
      "o1",
    );
    expect(r.status).toBe("warn");
    expect(r.detail).toContain("2 subjects are at a profile limit: traits_per_profile 2");
    expect(r.detail).toContain("acc_1 (traits_per_profile)");
  });

  it("skips on an older server and on an error", async () => {
    expect((await profileLimitsCheck({}, cfg(reply({ signals: [] })), "o1")).status).toBe("skip");
    expect((await profileLimitsCheck({}, cfg(reply({}, 500)), "o1")).status).toBe("skip");
  });
});
