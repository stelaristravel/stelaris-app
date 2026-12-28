"use client";
// The conversation with whoever prepares each trip, at the top of Trips. A dot means the member has something to do:
// read a message or answer a proposal. Reading or answering removes it (lib/attention).
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatRelative } from "@/lib/format";
import { lastWritten } from "@/lib/handoff";
import { hasTeamChat, needsMember, unreadFromTeam } from "@/lib/attention";
import { Avatar } from "@/components/Brand";
import { ButtonLink } from "@/components/Button";
import { BentoTile, TileHeader } from "@/components/Layout";
import { ADVISOR } from "@/mocks/people";
import type { TripWithDestination } from "@/services/trips";
import { useBranded } from "@/store/brand";

export function TeamChats({ trips }: { trips: TripWithDestination[] }) {
  const branded = useBranded();
  const chats = trips.filter(hasTeamChat);
  if (chats.length === 0) return null;
  const now = new Date().toISOString();
  return (
    <BentoTile className="mb-5">
      <TileHeader title="Chat with your trip team" />
      <ul className="-my-1 divide-y divide-line">
        {chats.map((t) => {
          const need = needsMember(t);
          const unread = unreadFromTeam(t);
          const last = lastWritten(t.messages);
          const name = !t.advisorName || t.advisorName === ADVISOR.name ? ADVISOR.fullName : t.advisorName;
          return (
            <li key={t.id} className="py-1">
              <Link href={`/trips/${t.id}/messages`} className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors duration-fast hover:bg-sunken/60">
                <span className="relative shrink-0">
                  <Avatar name={name} size={44} />
                  {need && <span aria-hidden className="absolute top-0 right-0 size-3 rounded-full bg-clay ring-2 ring-surface" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-ink">
                    {name} · {t.destination.city}
                  </span>
                  <span className={unread ? "block truncate text-sm font-medium text-ink" : "block truncate text-sm text-ink-2"}>
                    {last ? `${last.from === "user" ? "You: " : last.auto ? "Automatic: " : ""}${branded(last.body)}` : "No messages yet. Write any time, any day."}
                  </span>
                  <span className="block text-xs text-ink-3">
                    {unread > 0 ? `${unread} unread · ` : ""}
                    {last ? formatRelative(last.at, now) : ""}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-3" strokeWidth={1.5} />
              </Link>
              {need === "proposal" && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 pl-14">
                  <p className="text-sm text-ink-2">Your proposal is waiting for your answer.</p>
                  <ButtonLink href={`/trips/${t.id}/proposal`} size="sm">Review proposal</ButtonLink>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </BentoTile>
  );
}
