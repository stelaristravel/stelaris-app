"use client";
// Terms & Privacy placeholders (linked from A2's consent and Profile › Help). Real texts come with the LLC.
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandLockup } from "@/components/Brand";
import { Banner } from "@/components/Feedback";
import { useRouteId } from "../_shared/hooks";
import { useBranded } from "@/store/brand";
import { TextReveal } from "@/components/TextReveal";

const DOCS = {
  terms: {
    title: "Terms of Service",
    sections: [
      ["Who we are", "Rovai helps you plan trips, keep travel documents in one place and, on paid plans, have our team plan and book trips for you."],
      ["Your account", "You're responsible for the information you add and for keeping your password private."],
      ["Bookings", "On the Free plan you book on partner sites under their terms. On paid plans our team books with your approval of every option."],
      ["Changes", "We'll tell you before these terms change in a way that affects you."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["What we keep", "Your profile, your trips and the documents you add to your wallet."],
      ["How we use it", "To build your itineraries, pre-fill partner searches and, on paid plans, to book for you."],
      ["Documents", "Document numbers are shown masked. You can delete any document at any time."],
      ["Your choices", "You can export or delete your data from Profile."],
    ],
  },
} as const;

export function LGLegal() {
  const branded = useBranded();
  const router = useRouter();
  const id = useRouteId("doc");
  const doc = DOCS[id as keyof typeof DOCS] ?? DOCS.terms;
  return (
    <main id="main" className="mx-auto w-full max-w-2xl px-4 py-8 lg:py-14">
      <div className="mb-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/sign-up"))}
          className="-ml-2 flex h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-olive-600 hover:bg-olive-50"
        >
          <ArrowLeft aria-hidden className="size-[18px]" strokeWidth={1.75} />
          Back
        </button>
        <BrandLockup width={96} />
      </div>
      <h1 className="text-4xl">{doc.title}</h1>
      <Banner tone="info" className="mt-5">Placeholder text for the prototype. The final version comes with the company registration.</Banner>
      <div className="mt-8 space-y-7">
        {doc.sections.map(([h, p]) => (
          <section key={h}>
            <TextReveal as="h2" mode="scroll" className="text-xl">{h}</TextReveal>
            <p className="mt-2 max-w-[68ch] text-base text-ink-2">{branded(p)}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
