"use client";
// M3 · Messages — PROTOTYPE_SPEC §7-G. A simple thread with the trip's advisor (text, attachments as wallet chips),
// input + [Send]. The assistant replies after 2 s, labeled as such (lib/autoReply), until the member asks for a person
// with the button or by writing “agent” (lib/handoff). Open = read (Trips' dot goes away).
import { useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { ButtonLink } from "@/components/Button";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { InnerHeader } from "@/components/shell/Headers";
import { unreadFromTeam } from "@/lib/attention";
import { withPerson } from "@/lib/handoff";
import { ADVISOR } from "@/mocks/people";
import { memberService } from "@/services/member";
import { tripsService, type TripWithDestination } from "@/services/trips";
import { walletService } from "@/services/wallet";
import { useAction, useQuery } from "@/services/useQuery";
import { useReviewState, useRouteId, useToday } from "../_shared/hooks";
import { ChatHands, Composer, Thread } from "../_shared/Thread";
import { useBrandName, useBranded } from "@/store/brand";

export function M3Messages() {
  const branded = useBranded();
  const id = useRouteId();
  const trip = useQuery(`trip:${id}`, () => tripsService.get(id));
  const t = trip.status === "success" ? trip.data : null;
  const advisor = t?.advisorName ?? ADVISOR.name;
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-3xl flex-col lg:min-h-[calc(100dvh-4rem)]">
      <InnerHeader
        title={t?.mode === "rovai" ? (advisor === ADVISOR.name ? ADVISOR.fullName : advisor) : "Messages"}
        sub={t ? `${branded(ADVISOR.role)} · ${t.destination.city} trip` : undefined}
        back={`/trips/${id}/status`}
      />
      {trip.status === "loading" && (
        <LoadingBlock label="Loading messages">
          <div className="grid grid-cols-1 gap-3">
            <Skeleton className="h-14 w-2/3 rounded-lg" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-lg" />
            <Skeleton className="h-20 w-3/4 rounded-lg" />
          </div>
        </LoadingBlock>
      )}
      {trip.status === "error" && <ErrorState body={trip.error} onRetry={trip.retry} />}
      {t && <Conversation trip={t} advisor={advisor} />}
    </div>
  );
}

function Conversation({ trip, advisor }: { trip: TripWithDestination; advisor: string }) {
  const brandName = useBrandName();
  const review = useReviewState();
  const today = useToday();
  const docs = useQuery("wallet", walletService.list);
  const send = useAction(memberService.sendMessage);
  const pass = useAction(memberService.passTrip);
  const [sentId, setSentId] = useState<string | null>(null);

  // Reading is having the conversation on screen, also for a message that arrives meanwhile.
  const unread = unreadFromTeam(trip) > 0;
  useEffect(() => {
    if (unread) memberService.markMessagesRead(trip.id).catch(() => {});
  }, [unread, trip.id]);

  if (trip.mode !== "rovai")
    return (
      <EmptyState
        illustration="suitcase"
        title={`Messages open when ${brandName} plans this trip.`}
        body="Send the trip to an advisor and you can talk to them here."
        action={<ButtonLink href={`/trips/${trip.id}/review`} variant="secondary">Review trip</ButtonLink>}
      />
    );

  const messages = review === "empty" ? [] : trip.messages;
  const typing = !!sentId && messages.at(-1)?.id === sentId && !withPerson(messages);

  return (
    <>
      <div className="flex-1 pb-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-16 text-center">
            <span aria-hidden className="flex size-12 items-center justify-center rounded-full bg-olive-100 text-olive-700">
              <MessageSquareText className="size-5" strokeWidth={1.5} />
            </span>
            <h2 className="mt-4 text-xl">No messages yet</h2>
            <p className="mt-1 max-w-[36ch] text-base text-ink-2">Write any time, any day, about anything on this trip.</p>
          </div>
        ) : (
          <Thread
            messages={messages}
            docs={docs.status === "success" ? docs.data : []}
            counterpart={advisor}
            counterpartFull={advisor === ADVISOR.name ? ADVISOR.fullName : advisor}
            typing={typing}
            todayIso={today}
          />
        )}
      </div>
      <div className="sticky bottom-0 z-sticky -mx-4 border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:bottom-4 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <ChatHands name={advisor} messages={messages} pending={pass.pending} onPass={(person) => pass.run(trip.id, person)} />
        <Composer
          label={withPerson(messages) ? `Message ${advisor}` : "Message"}
          placeholder={withPerson(messages) ? `Message ${advisor}…` : "Write a message…"}
          pending={send.pending}
          onSend={async (body) => {
            const id = await send.run(trip.id, body);
            if (id) setSentId(id);
            return id;
          }}
        />
      </div>
    </>
  );
}
