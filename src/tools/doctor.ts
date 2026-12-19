import { doctor, obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "doctor",
  access: "read",
  description:
    "Checks the whole setup and says what is wrong: token, org, property and domains, server keys, clock skew, and (with an edge key) a test event round trip and a profile read-back. Sends one test event to the edge unless roundTrip is false.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, roundTrip: { type: "boolean" } }),
  run: doctor,
};
