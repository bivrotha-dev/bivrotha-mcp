import { HttpError } from "./_lib.ts";

/**
 * PF-108: a 410 cursor_expired names where to continue; the tool error says what to do about it.
 * Any other error comes back unchanged.
 */
export const resyncHint = (e: unknown): unknown => {
  if (!(e instanceof HttpError) || e.code !== "cursor_expired") return e;
  let after: string | undefined;
  try {
    after = (JSON.parse(e.body) as { resyncFrom?: { after?: string } }).resyncFrom?.after;
  } catch {
    // not JSON: the generic hint below
  }
  return new Error(
    `${e.message}\nChanges after that cursor were removed (the feed keeps 7 days). Read the people you follow again, then call profile_changes with ${
      after ? `after=${after}` : "no after"
    }.`,
  );
};
