import { call, obj, opt } from "./_lib.js";
import type { Tool } from "./_types.js";

interface Row {
  id: string;
  published: boolean;
}

/** Group: orientation. */
export const tool: Tool = {
  name: "sdk_status",
  access: "read",
  toolset: "config",
  op: "GET /sdks",
  description:
    "Which Bivrotha SDKs and packages are published, and the install command that works today " +
    "(GET /sdks; public, needs no token): per package the version in the repository, whether its " +
    "registry serves a release (publishedVersion, publishedAt, the npm next and latest tags) and " +
    "installHint, the registry's command once published and the git mirror's before. Checked every " +
    "6 hours. Read it before telling a user to run an install command.",
  inputSchema: obj({
    id: { type: "string", description: "Only this SDK or package, e.g. node, py, ruby, react" },
    published: {
      type: "boolean",
      description: "true: only packages a registry serves; false: only those not on a registry yet",
    },
  }),
  run: async (a, c) => {
    // public route: no token is sent, so the tool works before any credentials are set
    const body = (await call(c, `${c.apiUrl}/api/v1/sdks`, {})) as { sdks?: Row[] } | null;
    const id = opt(a, "id");
    const published = typeof a.published === "boolean" ? a.published : undefined;
    return {
      ...body,
      sdks: (body?.sdks ?? []).filter(
        (s) => (!id || s.id === id) && (published === undefined || s.published === published),
      ),
    };
  },
};
