"use client";
// Sheet & dialog (BRAND §8, §11): surface, rounded-xl, shadow-overlay; mobile sheets slide up.
// Native <dialog> + showModal() gives the focus trap and inert background (SPEC §10);
// Esc is intercepted so the exit animation plays. Motion: 320 ms ease-soft, reduced motion = fade.
import { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button, IconButton } from "./Button";

const EASE = [0.23, 1, 0.32, 1] as const;
// Closing is a response, so it is quicker than opening (220ms vs the 320ms sheet entrance).
const EXIT = { duration: 0.22, ease: EASE };

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let scrollLocks = 0;
function useScrollLock() {
  useEffect(() => {
    scrollLocks++;
    document.documentElement.style.overflow = "hidden";
    return () => {
      scrollLocks--;
      if (scrollLocks === 0) document.documentElement.style.overflow = "";
    };
  }, []);
}

/** Opens the <dialog> modally while mounted. Closing on hide also covers Next's Activity (hidden routes). */
export function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  useScrollLock();
  const onCancel = (e: React.SyntheticEvent) => {
    e.preventDefault();
    onClose();
  };
  return { ref, onCancel };
}

const dialogBase = "fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-ink";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** desktop width */
  size?: "sm" | "md" | "lg";
  hideTitle?: boolean;
};

export function Sheet(props: SheetProps) {
  return <AnimatePresence>{props.open && <SheetPanel {...props} />}</AnimatePresence>;
}

function SheetPanel({ onClose, title, description, children, footer, size = "md", hideTitle }: SheetProps) {
  const { ref, onCancel } = useModal(onClose);
  const titleId = useId();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const reduce = useReducedMotion();
  const drag = useDragControls();

  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : desktop
      ? { initial: { opacity: 0, y: 8, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 8, scale: 0.98, transition: EXIT } }
      : { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%", transition: EXIT } };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || (info.velocity.y > 400 && info.offset.y > 32)) onClose();
  };

  return (
    <dialog ref={ref} onCancel={onCancel} aria-labelledby={titleId} className={dialogBase}>
      <motion.div
        className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: EASE }}
      />
      <motion.div
        {...panelMotion}
        transition={{ duration: 0.32, ease: EASE }}
        drag={!desktop ? "y" : false}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.1, bottom: 1 }}
        onDragEnd={onDragEnd}
        className={cn(
          "absolute flex flex-col bg-surface shadow-overlay",
          "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-xl pb-[env(safe-area-inset-bottom)]",
          "lg:inset-x-auto lg:bottom-auto lg:top-1/2 lg:left-1/2 lg:max-h-[80dvh] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl lg:pb-0",
          size === "sm" && "lg:w-[420px]",
          size === "md" && "lg:w-[520px]",
          size === "lg" && "lg:w-[680px]",
        )}
      >
        {/* drag handle (mobile) */}
        <div className="flex justify-center pt-2.5 pb-1 lg:hidden" onPointerDown={(e) => drag.start(e)} style={{ touchAction: "none" }}>
          <span aria-hidden className="h-1 w-10 rounded-full bg-line-strong" />
        </div>
        <header className="flex items-start gap-3 px-5 pt-2 pb-3 lg:px-6 lg:pt-5">
          <div className="min-w-0 flex-1 pt-1.5">
            <h2 id={titleId} className={cn("text-2xl", hideTitle && "sr-only")}>{title}</h2>
            {description && <div className="mt-1 text-sm text-ink-2">{description}</div>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2">
            <X className="size-5" strokeWidth={1.5} />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-6 lg:pb-6">{children}</div>
        {footer && <footer className="border-t border-line px-5 py-3 lg:px-6">{footer}</footer>}
      </motion.div>
    </dialog>
  );
}

type ConfirmProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
};

/** Confirm dialog. Destructive actions are filled only inside this dialog (BRAND §8). */
export function ConfirmDialog(props: ConfirmProps) {
  return <AnimatePresence>{props.open && <ConfirmPanel {...props} />}</AnimatePresence>;
}

function ConfirmPanel({ onClose, onConfirm, title, body, confirmLabel, cancelLabel = "Cancel", destructive, loading }: ConfirmProps) {
  const { ref, onCancel } = useModal(onClose);
  const titleId = useId();
  const bodyId = useId();
  const reduce = useReducedMotion();
  return (
    <dialog ref={ref} onCancel={onCancel} aria-labelledby={titleId} aria-describedby={body ? bodyId : undefined} className={dialogBase}>
      <motion.div
        className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: EASE }}
      />
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center p-4 sm:items-center">
        <motion.div
          role="document"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="pointer-events-auto w-full max-w-sm rounded-xl bg-surface p-6 shadow-overlay"
        >
          <h2 id={titleId} className="text-2xl">{title}</h2>
          {body && <div id={bodyId} className="mt-2 text-sm text-ink-2">{body}</div>}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} autoFocus>{cancelLabel}</Button>
            <Button variant={destructive ? "destructive-solid" : "primary"} onClick={onConfirm} loading={loading}>
              {confirmLabel}
            </Button>
          </div>
        </motion.div>
      </div>
    </dialog>
  );
}
