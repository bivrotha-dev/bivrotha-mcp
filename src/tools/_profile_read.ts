/** Shared by lookup_profile and list_groups: a numeric argument as a query value. */
import type { Args } from "./_types.ts";

/** A finite number argument as text, or undefined when absent. The API checks the range. */
export const num = (a: Args, k: string): string | undefined =>
  typeof a[k] === "number" && Number.isFinite(a[k]) ? String(a[k]) : undefined;
