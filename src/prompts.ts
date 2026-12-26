/**
 * MCP prompts (DX-76): static templates that walk an agent through a task with the tools of this
 * server. Names and arguments are generic; a framework or a language is an argument, never part
 * of a prompt id.
 */
import type { Args } from "./tools/_types.ts";

export interface PromptArgument {
  name: string;
  description: string;
  required?: boolean;
}
export interface Prompt {
  name: string;
  description: string;
  arguments: PromptArgument[];
  /** The text of the one user message, from the arguments (already checked for the required ones). */
  render(a: Record<string, string>): string;
}

const arg = (name: string, description: string, required = false): PromptArgument => ({
  name,
  description,
  ...(required ? { required } : {}),
});
const NEVER_PRINT = "Never print a bvk_ secret or a token back unless the user asked for it.";

export const PROMPTS: Prompt[] = [
  {
    name: "integrate_web_app",
    description: "Add Bivrotha to a web app: property, public key, consent, SDK, a verified event",
    arguments: [
      arg("framework", "The web framework or runtime, e.g. react, vue, plain html", true),
    ],
    render: (a) =>
      [
        `Integrate Bivrotha into my ${a.framework} web app, one step at a time, checking each.`,
        "1. Call whoami, then list_properties; use the property I name, or register_property for a new one (ask me for its domain).",
        `2. search_docs for "quickstart ${a.framework}" and read the page it finds as the resource bivrotha://docs/<slug>; follow it for the install command and the init call.`,
        "3. Consent: nothing is sent before the visitor consents to a purpose. Read get_consent_settings, and ask me which purposes the app needs before you write any consent code.",
        "4. Use only the public key (bvp_) in the browser. Never put a bvk_ secret in client code.",
        "5. Send one event with send_test_event (test: true), then call event_fate with its eventId and explain_event if it was not stored. Finish with doctor.",
        NEVER_PRINT,
      ].join("\n"),
  },
  {
    name: "integrate_server",
    description: "Add Bivrotha to a backend: server key, SDK, identified events, a verified event",
    arguments: [arg("language", "The server language, e.g. node, python, go, java, ruby", true)],
    render: (a) =>
      [
        `Integrate Bivrotha into my ${a.language} backend, one step at a time, checking each.`,
        "1. Call whoami and list_properties; pick the property with me.",
        `2. search_docs for "${a.language} sdk" and read the page it finds as the resource bivrotha://docs/<slug>; follow it for the install command and the client setup.`,
        "3. The server uses a property id and a bvk_ secret from the environment; create_key issues one. Keep the secret out of the code, the logs and this chat.",
        "4. Every event needs a UUID eventId (event_id_from derives a stable one from the facts); `purposes` is optional (omitted, the edge uses the consent stored for the person).",
        "5. Send one event with send_test_event (test: true), then call event_fate with its eventId. Finish with doctor.",
        NEVER_PRINT,
      ].join("\n"),
  },
  {
    name: "debug_missing_event",
    description:
      "Find out why an event is not in the data: the whole path from the edge to storage",
    arguments: [
      arg("eventId", "The event's id, as sent"),
      arg("eventName", "The event's name, when the id is not known"),
      arg("subject", "The person's id as sent on events"),
    ],
    render: (a) => {
      const what = [
        a.eventId && `event id ${a.eventId}`,
        a.eventName && `event name ${a.eventName}`,
        a.subject && `subject ${a.subject}`,
      ].filter(Boolean);
      return [
        `An event is missing${what.length ? ` (${what.join(", ")})` : ""}. Find out why, in this order, and stop at the first answer that explains it.`,
        "1. doctor: is the token, org, property and key sound? Fix what it reports first.",
        `2. recent_events${a.eventName ? ` with event ${a.eventName}` : ""}: did the edge receive it at all? Check the status of each match.`,
        `3. event_fate${a.eventId ? ` with eventId ${a.eventId}` : " (by subject or status when there is no id)"}: the edge's own account: stored, quarantined, dropped or duplicate, with the reason code.`,
        "4. explain_event (and explain_code for a reason code): what the verdict means, what to change, and the registered schema of the event.",
        "5. If the call itself failed, get_request with the x-request-id of the failing call shows its status and error; list_requests with status error finds recent failures.",
        "Report the cause, the fix, and what you changed. Change nothing without telling me.",
      ].join("\n");
    },
  },
  {
    name: "build_audience",
    description: "Turn a goal into an audience: draft, preview the size, review, create",
    arguments: [arg("goal", "Who the audience should contain, in plain words", true)],
    render: (a) =>
      [
        `Build an audience for this goal: ${a.goal}`,
        "1. Learn the vocabulary: list_aspects and list_schemas show the traits and events that exist; use only names that match.",
        "2. draft_audience from the goal; read the warnings (names that match nothing, each with the closest real name).",
        "3. preview_audience: how many people it holds. Tell me the number and show me the definition.",
        "4. Only if I agree, create_audience. Do not create it before.",
        "5. Say which purpose the audience needs consent for, and how many people are reachable (consent_coverage).",
      ].join("\n"),
  },
  {
    name: "review_consent_setup",
    description: "Review how consent is configured: purposes, regions, keys, coverage, gaps",
    arguments: [],
    render: () =>
      [
        "Review this organization's consent setup and report the gaps. Change nothing.",
        "1. get_consent_settings and list_consent_settings_versions: the purposes, the category map and what changed lately.",
        "2. list_consent_region_groups and resolve_consent_policy for the regions the app serves: which default applies where.",
        "3. get_consent_keys: is a consent management platform connected, and does test_consent_webhook pass.",
        "4. consent_coverage: the share of people with a recorded choice, per purpose.",
        "5. list_dsr: open data subject requests and their deadlines; flag any overdue.",
        "End with a short list: what is fine, what is missing, what to do first.",
      ].join("\n"),
  },
  {
    name: "rotate_key_safely",
    description: "Rotate a key without downtime: overlap, deploy, verify, revoke the old one",
    arguments: [arg("keyId", "The id of the key to rotate", true)],
    render: (a) =>
      [
        `Rotate key ${a.keyId} without downtime.`,
        "1. list_keys: confirm the key, its scopes, its property and when it was last used.",
        "2. rotate_key with an overlapHours that gives me time to deploy (ask me how long). It asks me to confirm, and the old key keeps working during the overlap.",
        "3. The new secret is shown once. Hand it to me to store in the secret manager; do not write it into code, a file or this chat history beyond that one answer.",
        "4. After I deploy, check with doctor that the new key works and list_keys that the old one is no longer used.",
        "5. When the overlap is over and nothing uses the old key, revoke_key (it asks me to confirm).",
        NEVER_PRINT,
      ].join("\n"),
  },
];

/** The messages of a prompt, or an error text when it is unknown or an argument is missing. */
export function getPrompt(
  name: string,
  args: Args,
): { description: string; messages: unknown[] } | { error: string } {
  const p = PROMPTS.find((x) => x.name === name);
  if (!p) return { error: `Unknown prompt ${name}` };
  const given: Record<string, string> = {};
  for (const a of p.arguments) {
    const v = args[a.name];
    if (typeof v === "string" && v.trim()) given[a.name] = v.trim();
    else if (a.required) return { error: `Prompt ${name} needs the argument ${a.name}` };
  }
  return {
    description: p.description,
    messages: [{ role: "user", content: { type: "text", text: p.render(given) } }],
  };
}
