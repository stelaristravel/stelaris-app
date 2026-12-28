"use client";
// M4 · Your agent (Premium) — PROTOTYPE_SPEC §7-G. Agent card (photo, name, “Your Rovai agent”, “Write any time,
// any day.”), the thread across all trips. [Send message] · (Request a call). No hours and no reply time promised.
import { useState } from "react";
import { toast } from "sonner";
import { Phone } from "lucide-react";
import { Avatar } from "@/components/Brand";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile } from "@/components/Layout";
import { InnerHeader } from "@/components/shell/Headers";
import { withPerson } from "@/lib/handoff";
import { AGENT } from "@/mocks/people";
import { memberService } from "@/services/member";
import { useCurrentUser } from "@/services/session";
import { walletService } from "@/services/wallet";
import { useAction, useQuery } from "@/services/useQuery";
import { useToday } from "../_shared/hooks";
import { ChatHands, Composer, Thread } from "../_shared/Thread";
import { useBranded } from "@/store/brand";

export function M4Agent() {
  const user = useCurrentUser();
  const me = user.status === "success" ? user.data : null;
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-5xl flex-col lg:min-h-[calc(100dvh-4rem)]">
      <InnerHeader title="Your agent" back="/" />
      {user.status === "loading" && <AgentSkeleton />}
      {me && me.plan !== "premium" ? (
        <EmptyState
          illustration="suitcase"
          title="Your own agent comes with Premium."
          body="One person who knows how you travel, a message away on every trip."
          action={<ButtonLink href="/plans">See plans</ButtonLink>}
        />
      ) : me ? (
        <Agent />
      ) : null}
    </div>
  );
}

function AgentSkeleton() {
  return (
    <LoadingBlock label="Loading your agent">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-56 rounded-lg lg:col-span-4" />
        <Skeleton className="h-80 rounded-lg lg:col-span-8" />
      </div>
    </LoadingBlock>
  );
}

function Agent() {
  const branded = useBranded();
  const today = useToday();
  const thread = useQuery("agentThread", memberService.agentThread);
  const docs = useQuery("wallet", walletService.list);
  const send = useAction(memberService.sendToAgent);
  const pass = useAction(memberService.passAgent);
  const call = useAction(memberService.requestCall);
  const [sentId, setSentId] = useState<string | null>(null);

  if (thread.status === "loading") return <AgentSkeleton />;
  if (thread.status === "error") return <ErrorState body={thread.error} onRetry={thread.retry} />;
  const messages = thread.data;
  const typing = !!sentId && messages.at(-1)?.id === sentId && !withPerson(messages);

  const onCall = async () => {
    if (await call.run()) toast("Call requested. This is a demo, so nobody will call you.");
    else toast.error("We couldn't request the call. Try again.");
  };

  return (
    <div className="grid flex-1 grid-cols-1 grid-rows-[auto_1fr] gap-4 lg:grid-cols-12 lg:grid-rows-none lg:items-start lg:gap-6">
      <BentoTile wash="mist" className="lg:sticky lg:top-6 lg:col-span-4">
        <div className="flex items-center gap-4 lg:flex-col lg:items-start">
          <Avatar name={AGENT.fullName} size={64} />
          <div className="min-w-0">
            <h2 className="text-2xl">{AGENT.fullName}</h2>
            <p className="text-sm text-ink-2">{branded(AGENT.role)}</p>
          </div>
        </div>
        <p className="mt-4 text-base font-medium text-ink">{AGENT.availability}</p>
        <p className="mt-1 text-sm text-ink-2">Message {AGENT.name} about any trip: changes, upgrades, a dinner reservation, a problem at the airport.</p>
        <Button variant="secondary" block className="mt-5" onClick={onCall} loading={call.pending} icon={<Phone aria-hidden className="size-4" strokeWidth={1.75} />}>
          Request a call
        </Button>
      </BentoTile>

      <section aria-label={`Messages with ${AGENT.name}`} className="flex min-h-full flex-col lg:col-span-8">
        <div className="flex-1 pb-4">
          <Thread
            messages={messages}
            docs={docs.status === "success" ? docs.data : []}
            counterpart={AGENT.name}
            counterpartFull={AGENT.fullName}
            typing={typing}
            todayIso={today}
          />
        </div>
        <div className="sticky bottom-0 z-sticky -mx-4 border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:bottom-4 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <ChatHands name={AGENT.name} messages={messages} pending={pass.pending} onPass={(person) => pass.run(person)} />
          <Composer
            label={withPerson(messages) ? `Message ${AGENT.name}` : "Message"}
            placeholder={withPerson(messages) ? `Message ${AGENT.name}…` : "Write a message…"}
            pending={send.pending}
            submitLabel="Send message"
            onSend={async (body) => {
              const id = await send.run(body);
              if (id) setSentId(id);
              return id;
            }}
          />
        </div>
      </section>
    </div>
  );
}
