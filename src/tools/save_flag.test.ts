import { describe, expect, it } from "vitest";
import { tool } from "./save_flag.ts";

// A parsed JSON body: JSON.parse answers `any`, and these tests read it by shape.
type Json = ReturnType<typeof JSON.parse>;

describe("save_flag input schema (AJ-81)", () => {
  const props = (tool.inputSchema as { properties: Json }).properties;
  it("takes rollout guardrails with a metric, direction, limit and minimum sample", () => {
    const g = props.guardrails.items.properties;
    expect(Object.keys(g)).toEqual(
      expect.arrayContaining([
        "event",
        "metric",
        "direction",
        "maxDropPct",
        "maxChangePct",
        "minExposed",
      ]),
    );
    expect(g.direction.enum).toEqual(["drop", "rise"]);
    expect(g.metric.properties.kind.enum).toContain("count");
    expect(props.guardrailBaselineDays.maximum).toBe(28);
  });
});
