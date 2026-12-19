import { edge, enc, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "get_features",
  access: "read",
  edge: true,
  description:
    "Read profile features for a subject under a purpose, from the edge (what your app would see).",
  inputSchema: obj(
    { subject: S.str, names: { type: "array", items: { type: "string" } }, purpose: S.str },
    ["subject", "purpose"],
  ),
  run: (a, c) => {
    const q = new URLSearchParams({ purpose: str(a, "purpose") });
    if (Array.isArray(a.names) && a.names.length) q.set("keys", a.names.join(","));
    return edge(c, `/v1/profiles/${enc(str(a, "subject"))}/features?${q}`);
  },
};
