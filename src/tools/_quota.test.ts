import { describe, expect, it } from "vitest";
import { errorHint } from "./_lib.ts";
import { quotaLine } from "./_quota.ts";

describe("quotaLine (OP-45)", () => {
  it("names meter, used of limit and resetsAt", () => {
    expect(
      quotaLine({
        error: "quota_exceeded",
        meter: "accepted_events",
        used: 100000,
        limit: 100000,
        resetsAt: "2027-01-01T00:00:00Z",
        upgradeUrl: "https://app.example/billing",
      }),
    ).toBe(
      "quota used up for accepted_events (100000 of 100000); resets 2027-01-01T00:00:00Z; upgrade at https://app.example/billing",
    );
  });
  it("reads a nested error object and ignores other errors", () => {
    expect(
      quotaLine({
        error: { code: "quota_exceeded", meter: "activation_calls", limit: 5, used: 4 },
      }),
    ).toBe("quota used up for activation_calls (4 of 5)");
    expect(quotaLine({ error: "rate_limited" })).toBeUndefined();
    expect(quotaLine("x")).toBeUndefined();
  });
});

describe("errorHint on a quota stop (OP-45)", () => {
  it("is quota_exceeded, not rate_limited", () => {
    const body = JSON.stringify({
      error: "quota_exceeded",
      meter: "accepted_events",
      used: 5,
      limit: 5,
    });
    expect(errorHint(429, body)).toMatch(/^quota_exceeded: quota used up for accepted_events/);
    expect(errorHint(429, "{}")).toMatch(/^rate_limited/);
  });
});
