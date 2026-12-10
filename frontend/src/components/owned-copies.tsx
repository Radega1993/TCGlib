"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setCardQuantity } from "@/lib/library-actions";

export function OwnedCopies({
  externalId,
  owned,
  returnTo,
  size = "regular",
  label = true,
}: {
  externalId: number;
  owned: number;
  returnTo: string;
  size?: "regular" | "compact";
  label?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState(owned);
  const [seen, setSeen] = useState(owned);
  if (seen !== owned) {
    setSeen(owned);
    setValue(owned);
  }

  function change(next: number) {
    const previous = value;
    setValue(next);
    startTransition(async () => {
      const result = await setCardQuantity(externalId, "owned", next);
      if (!result.ok) {
        setValue(previous);
        if (result.error === "auth") {
          router.push(`/entrar?return=${encodeURIComponent(returnTo)}`);
        }
      } else {
        router.refresh();
      }
    });
  }

  const button =
    size === "compact"
      ? "inline-flex size-9 items-center justify-center rounded-lg bg-white text-base text-stone-900 ring-1 ring-stone-300 disabled:text-stone-300"
      : "inline-flex size-11 items-center justify-center rounded-lg bg-white text-lg text-stone-900 ring-1 ring-stone-300 disabled:text-stone-300";

  return (
    <div className="flex flex-col items-center gap-1">
      {label ? <span className="text-[11px] font-medium text-stone-500">Tienes</span> : null}
      <div className="flex items-center justify-center gap-1" role="group" aria-label="Copias que tienes">
      <button
        type="button"
        aria-label="Quitar una copia"
        disabled={isPending || value <= 0}
        onClick={() => change(value - 1)}
        className={button}
      >
        −
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums text-stone-950" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Añadir una copia"
        disabled={isPending || value >= 99}
        onClick={() => change(Math.min(99, value + 1))}
        className={button}
      >
        +
      </button>
      </div>
    </div>
  );
}
