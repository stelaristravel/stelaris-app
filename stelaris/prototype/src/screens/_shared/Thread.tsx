"use client";
// Message thread shared by M3 (trip advisor) and M4 (Premium agent) — PROTOTYPE_SPEC §7-G.
// Text only, attachments as wallet chips, input + [Send]. Enter sends, Shift+Enter adds a line.
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { ArrowUp, Bot } from "lucide-react";
import type { Message, WalletDoc } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Avatar } from "@/components/Brand";
import { Button } from "@/components/Button";
import { DocIcon } from "./WalletParts";
import { useBranded } from "@/store/brand";

const time = (at: string) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function dayLabel(at: string, todayIso: string) {
  const d = new Date(at);
  const key = d.toLocaleDateString("en-CA");
  if (key === todayIso) return "Today";
  const y = new Date(`${todayIso}T12:00:00`);
  y.setDate(y.getDate() - 1);
  if (key === y.toLocaleDateString("en-CA")) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function Thread({
  messages,
  docs = [],
  counterpart,
  counterpartFull,
  typing,
  todayIso,
  className,
}: {
  messages: Message[];
  docs?: WalletDoc[];
  counterpart: string;
  counterpartFull: string;
  /** An automatic reply is on its way (shown after the last message). */
  typing?: boolean;
  todayIso: string;
  className?: string;
}) {
  const branded = useBranded();
  const endRef = useRef<HTMLDivElement>(null);
  const count = messages.length + (typing ? 1 : 0);
  const first = useRef(true);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: first.current ? "instant" : "smooth" });
    first.current = false;
  }, [count]);

  return (
    <div className={cn("flex flex-col", className)}>
      <ol data-no-reveal aria-label={`Conversation with ${counterpart}`} className="flex flex-col gap-1.5">
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const mine = m.from === "user";
          const newDay = !prev || dayLabel(prev.at, todayIso) !== dayLabel(m.at, todayIso);
          const startsRun = newDay || prev.from !== m.from || !!prev.auto !== !!m.auto;
          const attached = (m.attachmentDocIds ?? []).map((id) => docs.find((d) => d.id === id)).filter((d): d is WalletDoc => !!d);
          return (
            <Fragment key={m.id}>
              {newDay && (
                <li aria-hidden className="my-3 flex items-center gap-3 text-xs text-ink-3 first:mt-0">
                  <span className="h-px flex-1 bg-line" />
                  {dayLabel(m.at, todayIso)}
                  <span className="h-px flex-1 bg-line" />
                </li>
              )}
              <li className={cn("flex items-end gap-2.5", mine ? "justify-end" : "justify-start", startsRun && i > 0 && !newDay && "mt-3")}>
                {!mine && (startsRun ? m.auto ? <AutoMark className="mb-5" /> : <Avatar name={counterpartFull} size={32} className="mb-5 shrink-0" /> : <span aria-hidden className="w-8 shrink-0" />)}
                <div className={cn("flex max-w-[82%] flex-col sm:max-w-[70%]", mine ? "items-end" : "items-start")}>
                  <span className="sr-only">{mine ? "You" : m.auto ? "Automatic reply" : m.author}: </span>
                  <p
                    className={cn(
                      "rounded-lg px-4 py-2.5 text-base whitespace-pre-line",
                      mine ? "rounded-br-sm bg-olive-700 text-white" : "rounded-bl-sm border border-line bg-surface text-ink",
                    )}
                  >
                    {branded(m.body)}
                  </p>
                  {attached.length > 0 && (
                    <ul aria-label="Attachments" className={cn("mt-1.5 flex flex-wrap gap-1.5", mine && "justify-end")}>
                      {attached.map((d) => (
                        <li key={d.id}>
                          <Link
                            href={`/wallet/${d.id}`}
                            className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3.5 pl-1 text-sm text-ink transition-colors duration-fast hover:border-line-strong hover:bg-sunken lg:min-h-9"
                          >
                            <DocIcon type={d.type} className="size-7! [&_svg]:size-3.5!" />
                            <span className="max-w-[24ch] truncate">{d.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <span className="mt-1 px-1 text-xs text-ink-3 tabular">
                    {m.auto && <span aria-hidden>{m.auto === "reply" ? "Automatic reply" : "Automatic message"} · </span>}
                    {time(m.at)}
                  </span>
                </div>
              </li>
            </Fragment>
          );
        })}
        {typing && (
          <li className="mt-3 flex items-end gap-2.5" aria-live="polite">
            <AutoMark />
            <p className="flex items-center gap-2 rounded-lg rounded-bl-sm border border-line bg-surface px-4 py-3 text-sm text-ink-3">
              <span aria-hidden className="flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="size-1.5 animate-typing rounded-full bg-ink-3 motion-reduce:animate-none" style={{ animationDelay: `${d * 160}ms` }} />
                ))}
              </span>
              Preparing an automatic reply
            </p>
          </li>
        )}
      </ol>
      <div ref={endRef} className="scroll-mb-40" />
    </div>
  );
}

/** Stands where a person's photo would be: this wasn't written by them. */
function AutoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-sunken text-ink-2", className)}>
      <Bot className="size-4" strokeWidth={1.5} />
    </span>
  );
}

/** Who answers here, said before writing (M3, M4). It goes away when the team answers for real. */
export function DemoChatNote({ name }: { name: string }) {
  return (
    <p className="mb-2 text-sm text-ink-2">
      This is a demo chat. Replies are automatic and nobody reads what you write. {name}&rsquo;s messages are examples.
    </p>
  );
}

/** Composer: grows to 5 lines; keeps the text if sending fails. */
export function Composer({
  placeholder,
  onSend,
  pending,
  label,
  submitLabel = "Send",
}: {
  placeholder: string;
  onSend: (body: string) => Promise<unknown>;
  pending: boolean;
  label: string;
  submitLabel?: string;
}) {
  const [body, setBody] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const empty = !body.trim();

  const grow = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const submit = async () => {
    if (empty || pending) return;
    const ok = await onSend(body);
    if (ok) {
      setBody("");
      requestAnimationFrame(() => {
        if (ref.current) ref.current.style.height = "";
      });
    } else toast.error("We couldn't send your message. Check your connection and try again.");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 rounded-lg border border-line-strong bg-surface p-1.5 pl-4 transition-colors duration-fast focus-within:border-olive-600 focus-within:ring-[3px] focus-within:ring-olive-200"
    >
      <label className="sr-only" htmlFor="composer">{label}</label>
      <textarea
        id="composer"
        ref={ref}
        rows={1}
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          grow();
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        maxLength={1000}
        className="max-h-[132px] min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-ink-3 lg:min-h-10 lg:py-2"
      />
      <Button type="submit" disabled={empty} loading={pending} icon={<ArrowUp aria-hidden className="size-4" strokeWidth={2} />} className="shrink-0">
        {submitLabel}
      </Button>
    </form>
  );
}
