"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Checkbox } from "@/components/Field";

/** The consent, on Create account and after signing in with Google. */
export function TermsCheckbox({ error, ...input }: { error?: string } & Omit<ComponentProps<typeof Checkbox>, "label">) {
  return (
    <div>
      <Checkbox
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "consent-error" : undefined}
        label={
          <>
            I agree to the{" "}
            <Link href="/legal/terms" className="font-medium text-olive-600 underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/legal/privacy" className="font-medium text-olive-600 underline underline-offset-2">Privacy Policy</Link>
          </>
        }
      />
      {error && <p id="consent-error" role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
