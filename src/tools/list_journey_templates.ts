import { mgmt, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (AJ-60). */
export const tool: Tool = {
  name: "list_journey_templates",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/templates",
  description:
    "The ten journey templates (GET /journeys/templates, public): abandoned_cart, activation_day1_day3, " +
    "trial_ending, plan_limit_reached, payment_failed, cancelled_rescue, winback_60d, saved_item_price_drop, " +
    "saved_item_back_in_stock and followed_source_new_item. Each has requires (the events, profile traits and " +
    "audiences it needs), params with their defaults (destination first) and its default definition. Build one " +
    "with create_journey.",
  inputSchema: obj({}),
  run: (_a, c) => mgmt(c, "/journeys/templates"),
};
