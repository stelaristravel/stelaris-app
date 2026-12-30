import { cn } from "@/lib/cn";

export function PasswordStrength({ score }: { score: number }) {
  return (
    <div aria-hidden className="mt-2 grid grid-cols-3 gap-1.5">
      {[1, 2, 3].map((n) => (
        <span key={n} className={cn("h-1 rounded-full transition-colors duration-base", score >= n ? "bg-olive-600" : "bg-sunken")} />
      ))}
    </div>
  );
}
