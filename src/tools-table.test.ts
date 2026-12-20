import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PART, renderTable, splice, tableFromDir } from "../scripts/tools-table.mjs";
import { TOOLS } from "./server.ts";

// PF-118: the table of every tool in docs/ai-agents is written from the tools, so no tool can be
// added without its row and no row can say what the server does not.
const table = renderTable(
  TOOLS.map((t) => ({
    name: t.name,
    access: t.access,
    toolset: t.toolset,
    edge: t.edge === true,
    sensitiveWhen: typeof t.sensitiveWhen === "function",
    description: t.description,
  })),
);

describe("the tools table of the AI agents guide", () => {
  it("the table read from the tool files is the table rendered from TOOLS", () => {
    expect(tableFromDir()).toBe(table);
  });

  // The docs page is the monorepo's: the public mirror carries the package alone.
  const partUrl = new URL(`../../../${PART}`, import.meta.url);
  it.skipIf(!existsSync(partUrl))(
    "the page holds exactly that table, and the aspect tools are in it",
    () => {
      const page = readFileSync(partUrl, "utf8");
      expect(splice(page, table), "run: node sdk/mcp/scripts/tools-table.mjs --write").toBe(page);
      for (const n of ["list_aspects", "get_aspect", "override_aspect", "clear_aspect_override"])
        expect(page).toContain(`| \`${n}\` |`);
    },
  );

  it("every tool has a row", () => {
    const rows = table.split("\n").slice(2);
    expect(rows).toHaveLength(TOOLS.length);
    for (const t of TOOLS) expect(table).toContain(`| \`${t.name}\` |`);
  });
});
