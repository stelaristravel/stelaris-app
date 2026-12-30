"use client";
import type { ReactNode } from "react";
import { MailCheck } from "lucide-react";
import { AuthHeading } from "./AuthLayout";

/** "Check your inbox": what to do after we send a link. */
export function MailSent({ title = "Check your inbox", body, children }: { title?: string; body: ReactNode; children: ReactNode }) {
  return (
    <div className="text-center lg:text-left">
      <span className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full bg-olive-50 text-olive-600 lg:mx-0">
        <MailCheck aria-hidden className="size-6" strokeWidth={1.5} />
      </span>
      <div role="status">
        <AuthHeading title={title} body={body} />
      </div>
      {children}
    </div>
  );
}

export const MailAddress = ({ children }: { children: string }) => <span className="font-semibold wrap-anywhere text-ink">{children}</span>;
