import { obj, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import { lookupRule, searchRules } from "./_rules.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "explain_code",
  access: "read",
  toolset: "debug",
  output: OUT.explain_code,
  description:
    "What a rule or reason code means and what to do about it: every `rule` of fields[] and warnings[] on a receipt and every `reason` of a receipt or fate (for example schema:unknown_schema, consent:no_consent_signal, bot:empty_user_agent, uuid_v7). Answers origin (edge or engine), whether a retry can help, the action (retry, fix_sender, fix_config, none) and one sentence of advice. Works offline from the registry bundled with this server (GET /v1/rules on the edge is the same list); a code it does not know gets the entries that contain it, or action none.",
  inputSchema: obj(
    { code: { ...S.str, description: "The rule or reason, exactly as the edge returned it" } },
    ["code"],
  ),
  run: async (a) => {
    const code = String(a.code ?? "").trim();
    if (!code) throw new Error("code is required");
    // the bare code of an engine reason (unknown_schema, withdrawn) is the entry with its prefix
    const entry = lookupRule(code) ?? lookupRule(`schema:${code}`) ?? lookupRule(`consent:${code}`);
    if (entry) return { known: true, ...entry, asked: code };
    return {
      known: false,
      code,
      action: "none",
      retryable: false,
      fix: "This server does not know the code. New codes are additive: treat it as informational, check GET /v1/rules on the edge for the current list, and raise it with whoever maintains the integration.",
      similar: searchRules(code).slice(0, 10),
    };
  },
};
