"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { setCardQuantity } from "@/lib/library-actions";

const SAVE_DELAY = 400;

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
  const [value, setValue] = useState(owned);
  const [seen, setSeen] = useState(owned);
  const latest = useRef(owned);
  const saved = useRef(owned);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = useRef(false);

  if (seen !== owned) {
    setSeen(owned);
    if (latest.current === saved.current) {
      latest.current = owned;
      saved.current = owned;
      setValue(owned);
    }
  }

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      if (latest.current !== saved.current) {
        void setCardQuantity(externalId, "owned", latest.current);
      }
    };
  }, [externalId]);

  function schedule() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void flush();
    }, SAVE_DELAY);
  }

  async function flush() {
    if (flushing.current) return;
    flushing.current = true;
    let failed = false;
    try {
      while (latest.current !== saved.current) {
        const target = latest.current;
        const result = await setCardQuantity(externalId, "owned", target);
        if (!result.ok) {
          latest.current = saved.current;
          setValue(saved.current);
          failed = true;
          if (result.error === "auth") {
            router.push(`/entrar?return=${encodeURIComponent(returnTo)}`);
          }
          break;
        }
        saved.current = target;
      }
    } finally {
      flushing.current = false;
    }
    if (failed) return;
    if (latest.current !== saved.current) {
      void flush();
      return;
    }
    if (!timer.current) router.refresh();
  }

  function change(next: number) {
    const clamped = Math.max(0, Math.min(99, next));
    latest.current = clamped;
    setValue(clamped);
    schedule();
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
          disabled={value <= 0}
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
          disabled={value >= 99}
          onClick={() => change(value + 1)}
          className={button}
        >
          +
        </button>
      </div>
    </div>
  );
}
