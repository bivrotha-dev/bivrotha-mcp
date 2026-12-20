import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-123). Development properties only. */
export const tool: Tool = {
  name: "delete_profile_fixture",
  access: "write",
  toolset: "people",
  destructive: true,
  op: "DELETE /profiles/fixtures",
  preview: (a) =>
    a.all === true
      ? `remove every test profile of property ${String(a.property)}`
      : `remove the test profile of ${String(a.subject)} on property ${String(a.property)}`,
  description:
    "DEV PROPERTIES ONLY. Remove one test profile (`subject`) or all of a property's (`all: true`) " +
    "(DELETE /profiles/fixtures), with the preference, feature, audience-member and group-member rows " +
    "it wrote. Rows your real events wrote are kept. Answers {deleted}. A production property answers " +
    "409 fixtures_non_production.",
  inputSchema: obj(
    {
      orgId: S.org,
      property: S.property,
      subject: { type: "string" },
      all: {
        type: "boolean",
        description: "Remove every test profile of the property (instead of `subject`).",
      },
    },
    ["property"],
  ),
  run: (a, c) => {
    const all = a.all === true;
    if (all === (opt(a, "subject") !== undefined)) throw new Error("name one subject, or set all");
    return mgmt(
      c,
      `/profiles/fixtures?${orgQuery(orgOf(a, c), { property: str(a, "property"), ...(all ? { all: "1" } : { subject: opt(a, "subject") }) })}`,
      { method: "DELETE" },
    );
  },
};
