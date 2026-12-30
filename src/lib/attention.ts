// What a trip planned by the team needs from its member: the dot on Trips and the chat list there.
import { isHandoff } from "./handoff";
import type { Trip } from "./types";

type T = Pick<Trip, "mode" | "status" | "messages" | "messagesReadAt">;

/** Trips with a conversation worth finding: the team plans them and they aren't over. */
export const hasTeamChat = (t: T) => t.mode === "rovai" && t.status !== "completed";

/** Messages from the team the member hasn't opened or answered. Automatic replies don't ask for anything. */
export function unreadFromTeam(t: T): number {
  const answered = t.messages.reduce((at, m) => (m.from === "user" && m.at > at ? m.at : at), "");
  const seen = (t.messagesReadAt ?? "") > answered ? t.messagesReadAt! : answered;
  return t.messages.filter((m) => m.from !== "user" && m.auto !== "reply" && !isHandoff(m) && m.at > seen).length;
}

/** A proposal waits for a decision until it's answered; a message, until it's read. */
export function needsMember(t: T): "proposal" | "message" | null {
  if (!hasTeamChat(t)) return null;
  if (t.status === "ready_for_review") return "proposal";
  return unreadFromTeam(t) > 0 ? "message" : null;
}
