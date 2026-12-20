import { edge, enc, obj, S, str, testFlag } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "get_features",
  access: "read",
  toolset: "people",
  op: "GET /v1/profiles/{subject}/features",
  edge: true,
  description:
    "Read profile features for a subject under a purpose, from the edge (what your app would see).",
  inputSchema: obj(
    {
      subject: S.str,
      names: { type: "array", items: { type: "string" } },
      purpose: S.str,
      timeoutMs: {
        type: "integer",
        minimum: 20,
        maximum: 3000,
        description:
          "Edge deadline in ms. Past it the answer is empty with fallback: deadline (not metered)",
      },
      test: testFlag,
    },
    ["subject", "purpose"],
  ),
  run: (a, c) => {
    const q = new URLSearchParams({ purpose: str(a, "purpose") });
    if (Array.isArray(a.names) && a.names.length) q.set("keys", a.names.join(","));
    const t = num(a, "timeoutMs");
    if (t) q.set("timeoutMs", t);
    return edge(c, `/v1/profiles/${enc(str(a, "subject"))}/features?${q}`, {}, a.test === true);
  },
};
