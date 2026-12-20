import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_size_conversions",
  access: "read",
  toolset: "catalog",
  op: "GET /aspects/size-conversions",
  description:
    "The size conversion table behind the `size` aspect type (GET /aspects/size-conversions): one " +
    "size in every system, so uk 8 and us 9 in the men's footwear table are one row. domain is " +
    "footwear (scales mens, womens, kids; columns us, uk, eu, cm, mondopoint), tops, bottoms, " +
    "dresses, outerwear (scales mens, womens; columns alpha or in, us, uk, eu, fr, it, jp) or " +
    "vintage_offsets (a default tag-size offset per decade for women's numeric dress sizes, to " +
    "prefill apparel.vintage_size_offset). Without scale the rows of every scale come back, each " +
    "with its scale. A size value is {system, value, scale?, width?, length?}; a customer's own " +
    "apparel.brand_size_map wins over this brand-neutral table.",
  inputSchema: obj(
    {
      orgId: S.org,
      domain: {
        type: "string",
        enum: ["footwear", "tops", "bottoms", "dresses", "outerwear", "vintage_offsets"],
      },
      scale: { type: "string", enum: ["mens", "womens", "kids"] },
    },
    ["domain"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/size-conversions?${orgQuery(orgOf(a, c), {
        domain: str(a, "domain"),
        scale: opt(a, "scale"),
      })}`,
    ),
};
