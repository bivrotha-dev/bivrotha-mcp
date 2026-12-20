import { call, obj, opt, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const KINDS = ["wrong", "missing", "unclear", "broken_example"];

/** Group: orientation. */
export const tool: Tool = {
  name: "report_docs_problem",
  access: "write",
  toolset: "config",
  op: "POST /docs/feedback",
  description:
    "Report a problem with a docs page or a package: POST /docs/feedback, public, needs no token " +
    "and no GitHub account. `page` is a doc slug (quickstart, concepts/purposes), packages/<name> or " +
    "a package name; `kind` says what is wrong (wrong, missing, unclear, broken_example); `message` " +
    "is 10 to 4000 characters and should name the step, the symbol or the sentence. Returns an id " +
    "and a trackingUrl to follow the report. At most 5 reports an hour from one address; send " +
    "one report per problem, and only when a doc or package really is wrong. Never put secrets " +
    "or customer data in the message.",
  inputSchema: obj(
    {
      page: { ...S.str, description: "Doc slug or package name, e.g. quickstart or packages/node" },
      kind: { type: "string", enum: KINDS },
      message: { ...S.str, minLength: 10, maxLength: 4000 },
      sdk: { ...S.str, description: "The SDK or package concerned" },
      sdkVersion: S.str,
      requestId: { ...S.str, description: "A request id of the failing call" },
    },
    ["page", "kind", "message"],
  ),
  run: (a, c) => {
    const kind = str(a, "kind");
    if (!KINDS.includes(kind)) throw new Error(`kind is one of ${KINDS.join(", ")}`);
    const body: Record<string, string> = { page: str(a, "page"), kind, message: str(a, "message") };
    for (const k of ["sdk", "sdkVersion", "requestId"]) {
      const v = opt(a, k);
      if (v) body[k] = v;
    }
    // public route: no token is sent, so the tool works before any credentials are set
    return call(c, `${c.apiUrl}/api/v1/docs/feedback`, {
      ...post(body),
      headers: { "content-type": "application/json" },
    });
  },
};
