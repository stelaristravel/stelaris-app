// Who has a conversation (M3, M4): the automatic assistant, or the person once the member asks for one.
// The thread itself says it: the last hand-off line in it wins, and a new conversation starts with the assistant.
import type { Message } from "./types";

type M = Pick<Message, "auto">;

export const isHandoff = (m: M) => m.auto === "to_person" || m.auto === "to_assistant";

/** The person has it: automatic replies stay off. */
export const withPerson = (thread: M[]) => thread.findLast(isHandoff)?.auto === "to_person";

/** The last thing somebody (or the assistant) wrote, for the previews. */
export const lastWritten = <T extends M>(thread: T[]) => thread.findLast((m) => !isHandoff(m));

const PERSON = String.raw`(?:agente?s?|humanos?|humans?|real person|persona real|asesora?|advisor|representantes?|representatives?)`;
// The word alone is enough (“agente”, “agent”). “Advisor” or “someone” only count when asking to talk to them.
const WORD = /\b(?:agente?s?|humanos?|humans?|real person|persona real|representantes?|representatives?)\b/i;
const TALK =
  /\b(?:talk|speak|chat)\s+(?:to|with)\s+(?:an?\s+|my\s+|the\s+)?(?:person|advisor|someone|somebody)\b|\b(?:hablar|comunicar(?:me|se)?|chatear)\s+con\s+(?:una?\s+|mi\s+|el\s+|la\s+)?(?:persona|asesora?|alguien)\b/i;
const REFUSED = new RegExp(
  String.raw`\b(?:no|not|don['’]?t|sin|without)\s+(?:(?:quiero|necesito|want|need|hablar con|talk to|speak to|to|an?|any|una?|el|la|al|the|ning[uú]n|con|with)\s+)*${PERSON}\b`,
  "gi",
);

/** Does the message ask for a person? “I don't need an agent” doesn't. */
export function asksForPerson(body: string): boolean {
  const text = body.replace(REFUSED, " ");
  return WORD.test(text) || TALK.test(text);
}
