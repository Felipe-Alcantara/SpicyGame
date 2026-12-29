import { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** Pílula que liga e desliga uma opção, como as categorias de uma carta. */
export function ChipToggle({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs transition toque:min-h-11",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70",
        pressed
          ? "border-rose-400/50 bg-rose-500/20 text-rose-100"
          : "border-white/10 bg-white/5 text-rose-100/60 hover:text-rose-100/80"
      )}
    >
      {children}
    </button>
  );
}
