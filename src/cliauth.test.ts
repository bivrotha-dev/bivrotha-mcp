import { describe, expect, it, vi } from "vitest";
import { cliConfigDir, resolveCliCreds } from "./cliauth.ts";

const file = {
  current: "work",
  profiles: { work: { org: "o1", property: "p1", apiUrl: "http://api" } },
};

describe("cli credentials", () => {
  it("reuses the CLI login for the current profile", () => {
    const secret = vi.fn((a: string) => ({ "token:work": "bvpat_x", "key:p1": "bvk_y" })[a]);
    expect(resolveCliCreds({}, file, secret)).toEqual({
      apiUrl: "http://api",
      edgeUrl: undefined,
      token: "bvpat_x",
      apiKey: "bvk_y",
      propertyId: "p1",
      orgId: "o1",
    });
  });
  it("lets env win and never touches secrets without a saved profile", () => {
    const secret = vi.fn(() => "s");
    const r = resolveCliCreds({ BIVROTHA_TOKEN: "t", BIVROTHA_ORG: "o2" }, file, secret);
    expect(r.token).toBe("t");
    expect(r.orgId).toBe("o2");
    const none = vi.fn(() => "s");
    expect(resolveCliCreds({ BIVROTHA_PROFILE: "nope" }, file, none).token).toBeUndefined();
    expect(none).not.toHaveBeenCalled();
  });
  it("finds the config dir like the CLI", () => {
    expect(cliConfigDir({ BIVROTHA_CONFIG_DIR: "/c" })).toBe("/c");
    expect(cliConfigDir({ XDG_CONFIG_HOME: "/x" })).toBe("/x/bivrotha");
    expect(cliConfigDir({ HOME: "/h" })).toBe("/h/.config/bivrotha");
  });
});
