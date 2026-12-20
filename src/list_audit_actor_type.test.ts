import { expect, it } from "vitest";
import { TOOLS } from "./server.ts";

// OP-98: the audit actor type of staff is bivrotha_staff; operator and staff stay accepted aliases.
it("list_audit actorType accepts bivrotha_staff and the staff aliases", () => {
  const t = TOOLS.find((x) => x.name === "list_audit");
  const e = (t?.inputSchema as { properties: { actorType: { enum: string[] } } })?.properties
    .actorType.enum;
  expect(e).toEqual(
    expect.arrayContaining(["bivrotha_staff", "operator", "staff", "system", "user"]),
  );
});
