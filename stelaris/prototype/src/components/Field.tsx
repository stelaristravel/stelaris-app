"use client";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Check, Eye, EyeOff, CircleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

// Inputs per BRAND §8: surface, line-strong border, rounded-sm, h-44, label above (14px ink-2),
// helper/error below. Focus: border olive-500 + ring olive-200.
const control =
  "w-full rounded-sm border bg-surface text-ink placeholder:text-ink-3 outline-none " +
  "transition-[border-color,box-shadow] duration-fast ease-soft " +
  "focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200 disabled:bg-sunken disabled:text-ink-3";

type FieldShell = { label: string; helper?: ReactNode; error?: string | null; hideLabel?: boolean; optional?: boolean };

function Message({ id, helper, error }: { id: string; helper?: ReactNode; error?: string | null }) {
  if (error)
    return (
      <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm text-danger" role="alert">
        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        {error}
      </p>
    );
  if (helper) return <p id={id} className="mt-1.5 text-sm text-ink-3">{helper}</p>;
  return null;
}

export function Label({ htmlFor, children, hidden, optional }: { htmlFor: string; children: ReactNode; hidden?: boolean; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-sm font-medium text-ink-2", hidden && "sr-only")}>
      {children}
      {optional && <span className="font-normal text-ink-3"> (optional)</span>}
    </label>
  );
}

export function Input({
  label,
  helper,
  error,
  hideLabel,
  optional,
  leading,
  trailing,
  className,
  id: idProp,
  type = "text",
  ...rest
}: FieldShell & ComponentProps<"input"> & { leading?: ReactNode; trailing?: ReactNode }) {
  const auto = useId();
  const id = idProp ?? auto;
  const msgId = `${id}-msg`;
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className={className}>
      <Label htmlFor={id} hidden={hideLabel} optional={optional}>{label}</Label>
      <div className="relative">
        {leading && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-3">{leading}</span>}
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helper ? msgId : undefined}
          className={cn(
            control,
            "h-11 px-3.5",
            leading && "pl-10",
            (isPassword || trailing) && "pr-12",
            error ? "border-danger" : "border-line-strong",
          )}
          {...rest}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-sm text-ink-3 hover:text-ink-2"
          >
            {show ? <EyeOff className="size-[18px]" strokeWidth={1.5} /> : <Eye className="size-[18px]" strokeWidth={1.5} />}
          </button>
        ) : (
          trailing && <span className="absolute inset-y-0 right-3.5 flex items-center">{trailing}</span>
        )}
      </div>
      <Message id={msgId} helper={helper} error={error} />
    </div>
  );
}

export function Textarea({
  label,
  helper,
  error,
  hideLabel,
  optional,
  className,
  maxLength,
  value,
  id: idProp,
  ...rest
}: FieldShell & ComponentProps<"textarea">) {
  const auto = useId();
  const id = idProp ?? auto;
  const msgId = `${id}-msg`;
  const length = typeof value === "string" ? value.length : 0;
  return (
    <div className={className}>
      <Label htmlFor={id} hidden={hideLabel} optional={optional}>{label}</Label>
      <textarea
        id={id}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helper ? msgId : undefined}
        className={cn(control, "min-h-24 resize-y px-3.5 py-2.5", error ? "border-danger" : "border-line-strong")}
        {...rest}
      />
      <div className="flex items-start justify-between gap-3">
        <Message id={msgId} helper={helper} error={error} />
        {maxLength && (
          <span className="mt-1.5 ml-auto shrink-0 text-xs text-ink-3 tabular" aria-live="polite">
            {length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}

export function Checkbox({ label, className, id: idProp, ...rest }: { label: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <label htmlFor={id} className={cn("group inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink-2", className)}>
      <span className="relative inline-flex">
        <input id={id} type="checkbox" className="peer size-5 appearance-none rounded-[6px] border border-line-strong bg-surface transition-colors duration-fast checked:border-olive-600 checked:bg-olive-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-500" {...rest} />
        <Check aria-hidden className="pointer-events-none absolute inset-0 m-auto size-3.5 text-white opacity-0 peer-checked:opacity-100" strokeWidth={2.5} />
      </span>
      <span>{label}</span>
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
        {description && <p id={`${id}-desc`} className="text-xs text-ink-3">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        aria-describedby={description ? `${id}-desc` : undefined}
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "hit-44 h-7 w-12 shrink-0 rounded-full border transition-colors duration-base ease-soft disabled:opacity-45",
          checked ? "border-olive-600 bg-olive-600" : "border-line-strong bg-sunken",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute top-0.5 left-0.5 size-[22px] rounded-full bg-surface shadow-lift transition-transform duration-base ease-soft",
            checked && "translate-x-5",
          )}
        />
      </button>
    </div>
  );
}

/** Native select with the input look (BRAND §8). Native keeps mobile pickers and screen readers right. */
export function Select({
  label,
  helper,
  error,
  hideLabel,
  optional,
  className,
  id: idProp,
  children,
  ...rest
}: FieldShell & ComponentProps<"select">) {
  const auto = useId();
  const id = idProp ?? auto;
  const msgId = `${id}-msg`;
  return (
    <div className={className}>
      <Label htmlFor={id} hidden={hideLabel} optional={optional}>{label}</Label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helper ? msgId : undefined}
        className={cn(control, "h-11 px-3", error ? "border-danger" : "border-line-strong")}
        {...rest}
      >
        {children}
      </select>
      <Message id={msgId} helper={helper} error={error} />
    </div>
  );
}
