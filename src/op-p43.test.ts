import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

// OP-16, OP-17: clone_property, promote_property (a dry run unless told otherwise) and the
// environment confirmation on update_property.
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };
const P = "0197e0a0-5a11-7c3e-9d2f-3b6a4c8e1f21";
const Q = "0197e0a0-5a11-7c3e-9d2f-3b6a4c8e1f22";
const call = async (name: string, args: Record<string, unknown>) => {
  const seen: { url: string; init: RequestInit }[] = [];
  const f = vi.fn<typeof fetch>(async (u, init) => {
    seen.push({ url: String(u), init: init ?? {} });
    return Response.json({});
  });
  await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...base, fetch: f },
  );
  return seen;
};
const header = (r: { init: RequestInit } | undefined, k: string) =>
  (r?.init.headers as Record<string, string> | undefined)?.[k];

describe("clone_property, promote_property (OP-16)", () => {
  it("clone posts the environment and the sections to the property's clone route", async () => {
    const [r] = await call("clone_property", {
      propertyId: P,
      environment: "staging",
      include: ["consent"],
    });
    expect(new URL(r?.url ?? "").pathname).toBe(`/api/v1/properties/${P}/clone`);
    expect(r?.init.method).toBe("POST");
    expect(JSON.parse(String(r?.init.body))).toEqual({
      environment: "staging",
      include: ["consent"],
    });
  });

  it("promote is a dry run unless dryRun is false, and sends the headers it is given", async () => {
    const [dry] = await call("promote_property", { propertyId: P, to: Q });
    expect(JSON.parse(String(dry?.init.body))).toEqual({ to: Q, dryRun: true });
    const [real] = await call("promote_property", {
      propertyId: P,
      to: Q,
      dryRun: false,
      planDigest: "a".repeat(64),
      approval: "0197e0a0-0000-7000-8000-0000000000aa",
      confirmEnvironment: "prod",
    });
    expect(JSON.parse(String(real?.init.body))).toMatchObject({
      dryRun: false,
      planDigest: "a".repeat(64),
    });
    expect(header(real, "x-config-approval")).toBe("0197e0a0-0000-7000-8000-0000000000aa");
    expect(header(real, "x-confirm-environment")).toBe("prod");
  });

  it("update_property sends confirmEnvironment as the header, not in the body", async () => {
    const [r] = await call("update_property", {
      propertyId: P,
      environment: "dev",
      confirmEnvironment: "dev",
    });
    expect(header(r, "x-confirm-environment")).toBe("dev");
    expect(JSON.parse(String(r?.init.body))).not.toHaveProperty("confirmEnvironment");
  });
});
