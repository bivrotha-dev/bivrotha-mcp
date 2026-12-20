import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const KINDS = ["access", "delete", "opt_out", "rectify", "restrict", "object", "portability"];

/** Group: data subject requests (DX-75). */
export const tool: Tool = {
  name: "create_dsr",
  access: "sensitive",
  toolset: "people",
  op: "POST /dsr",
  openWorld: true,
  preview: (a) =>
    `File a ${String(a.kind)} data subject request for ${String(a.subject ?? `group ${String(a.group)}`)}: it runs now and may erase or export the person's data.`,
  description:
    "File a data subject request for any subject reference (POST /dsr): the caller is the " +
    "controller and has verified the person, so nobody is contacted and the request runs. " +
    "`kind` is access (export), delete (erasure), opt_out, rectify, restrict, object or " +
    "portability. `subject` is an id as sent on events, or account:, anon:, email:, phone:, " +
    "hashed_email:, a profile id or ext:<namespace>:<id>. Needs the user's confirmation " +
    "(confirmationToken). A delete cannot be undone. Read the result with get_dsr. The answer's " +
    "`ownedItems` counts catalog items owned by the subject id; they are erased only with includeOwned.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: { enum: KINDS },
      subject: { ...S.str, description: "Any reference to the person" },
      group: {
        ...S.str,
        description:
          "File it about a group (a store, a seller): alone for the whole group (access or delete), with subject for that person in that group only",
      },
      propertyId: { ...S.property, description: "Omit to act on every property the person is on" },
      jurisdiction: { type: "string", description: "A code of GET /dsr/jurisdictions, e.g. gdpr" },
      hold: { type: "boolean", description: "File it on hold: nothing runs until released" },
      includeOwned: {
        type: "boolean",
        description:
          "delete: also erase the catalog items owned by `owner` (default false; the answer's ownedItems says how many exist). access: link the owner export.",
      },
      owner: { ...S.str, description: "Catalog owner id for includeOwned; defaults to subject" },
      confirm: S.confirm,
    },
    ["kind"],
  ),
  run: (a, c) => {
    if (!KINDS.includes(str(a, "kind"))) throw new Error(`kind is one of ${KINDS.join(", ")}`);
    if (!a.subject && !a.group) throw new Error("subject or group is required");
    const { orgId: _o, confirm: _c, dryRun: _d, ...body } = a;
    return mgmt(c, `/dsr?${orgQuery(orgOf(a, c))}`, post({ ...body, orgId: orgOf(a, c) }));
  },
};
