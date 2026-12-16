"use client";

/** Плоские примитивы интерфейса в духе Telegram: сплошные фоны,
 *  без blur/stекла/WebGL. Одна система кнопок, полей, сегментов. */

import {
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

type Variant = "primary" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm rounded-xl",
  md: "h-11 px-4 text-sm rounded-xl",
  lg: "h-12 px-5 text-[15px] rounded-xl",
};

const VARIANT: Record<Variant, string> = {
  primary: "bg-accent text-white shadow-md shadow-accent/25 hover:bg-accent-strong",
  ghost: "border border-white/10 bg-white/[0.07] text-foreground hover:bg-white/[0.12]",
  outline: "border border-white/15 text-foreground hover:bg-white/[0.06]",
  danger: "border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20",
};

export function btnClass(
  opts: { variant?: Variant; size?: Size; full?: boolean; className?: string } = {}
): string {
  const { variant = "primary", size = "md", full, className } = opts;
  return [
    "inline-flex select-none items-center justify-center gap-2 font-semibold transition-all active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-60",
    SIZE[size],
    VARIANT[variant],
    full && "w-full",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Btn({
  variant = "primary",
  size = "md",
  full,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  full?: boolean;
}) {
  return (
    <button type="button" className={btnClass({ variant, size, full, className })} {...rest}>
      {children}
    </button>
  );
}

/** Кнопка с состояниями «ждём / готово / ошибка» — замена GlassActionButton. */
export function ActionBtn({
  onAction,
  onSuccess,
  pendingLabel = "Ждём…",
  successLabel = "Готово",
  errorLabel = "Не вышло — повтори",
  variant = "primary",
  size = "lg",
  full,
  disabled,
  className,
  children,
}: {
  onAction: () => Promise<unknown> | unknown;
  onSuccess?: () => void;
  pendingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  variant?: Variant;
  size?: Size;
  full?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [state, setState] = useState<"idle" | "pending" | "ok" | "err">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function run() {
    if (state === "pending") return;
    setState("pending");
    try {
      await onAction();
      setState("ok");
      onSuccess?.();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 1500);
    } catch {
      setState("err");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 2400);
    }
  }

  const label =
    state === "pending"
      ? pendingLabel
      : state === "ok"
        ? successLabel
        : state === "err"
          ? errorLabel
          : children;

  return (
    <button
      type="button"
      disabled={disabled || state === "pending"}
      onClick={() => void run()}
      className={btnClass({ variant, size, full, className })}
    >
      {label}
    </button>
  );
}

/* ---------- Поля ---------- */

export const inputCls = (opts: { icon?: boolean; invalid?: boolean; className?: string } = {}) =>
  [
    "w-full h-12 rounded-xl border bg-white/[0.06] px-3.5 text-[15px] text-foreground",
    "placeholder:text-white/30 border-white/10 transition-colors",
    "focus:border-accent/70 focus:bg-white/[0.09] focus:outline-none",
    opts.icon && "pl-10",
    opts.invalid && "border-rose-500/70",
    opts.className,
  ]
    .filter(Boolean)
    .join(" ");

export const areaCls = (className?: string) =>
  [
    "w-full resize-none rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-[15px] text-foreground",
    "placeholder:text-white/30 transition-colors focus:border-accent/70 focus:bg-white/[0.09] focus:outline-none",
    className,
  ]
    .filter(Boolean)
    .join(" ");

export function Input({
  start,
  invalid,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { start?: ReactNode; invalid?: boolean }) {
  return (
    <div className="relative w-full">
      {start && (
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/35">
          {start}
        </span>
      )}
      <input className={inputCls({ icon: !!start, invalid, className })} {...rest} />
    </div>
  );
}

export function Area(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea className={areaCls(className)} {...rest} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-[13px] font-medium text-white/55"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-white/40">{hint}</p>}
    </div>
  );
}

export function Select({
  label,
  options,
  value,
  onChange,
  name,
  id,
  className,
}: {
  label?: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  name?: string;
  id?: string;
  className?: string;
}) {
  return (
    <div className={["flex flex-col gap-1.5", className].filter(Boolean).join(" ")}>
      {label && (
        <label htmlFor={id} className="text-[13px] font-medium text-white/55">
          {label}
        </label>
      )}
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-[15px] text-foreground transition-colors focus:border-accent/70 focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#16161a] text-white">
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Сегменты (как переключатели в Telegram): активный — белый. */
export function SegTabs({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={["flex gap-1 rounded-xl border border-white/10 bg-white/[0.05] p-1", className]
        .filter(Boolean)
        .join(" ")}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={[
            "flex-1 rounded-lg px-2 py-1.5 text-[13px] whitespace-nowrap transition-colors",
            value === o.value
              ? "bg-white font-semibold text-black"
              : "font-medium text-white/55 hover:text-white/85",
          ].join(" ")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Нативный range вместо WebGL-слайдера. */
export function RangeSlider({
  label,
  min,
  max,
  step,
  value,
  onChange,
  id,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  id?: string;
}) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-semibold tracking-wide text-white/55 uppercase">
          {label}
        </label>
        <span className="text-sm font-bold tabular-nums">{value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range w-full"
      />
    </div>
  );
}

/** Свайп-подтверждение (старт/финиш тура) — обычный drag, без стекла. */
export function SlideConfirm({
  onConfirm,
  pendingLabel = "Ждём…",
  successLabel = "Готово",
  children,
  tone = "accent",
  className,
}: {
  onConfirm: () => Promise<unknown> | unknown;
  pendingLabel?: string;
  successLabel?: string;
  children: ReactNode;
  tone?: "accent" | "emerald";
  className?: string;
}) {
  const [x, setX] = useState(0);
  const [state, setState] = useState<"idle" | "pending" | "ok">("idle");
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const THUMB = 44;
  const gap = 6;

  function maxX() {
    const track = trackRef.current;
    return track ? Math.max(0, track.clientWidth - THUMB - gap * 2) : 0;
  }

  function onDown(e: ReactPointerEvent) {
    if (state !== "idle") return;
    dragging.current = true;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  function onMove(e: ReactPointerEvent) {
    if (!dragging.current) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const raw = e.clientX - rect.left - THUMB - gap;
    setX(Math.min(maxX(), Math.max(0, raw)));
  }

  async function onUp() {
    if (!dragging.current) return;
    dragging.current = false;
    if (x >= maxX() * 0.88) {
      setX(maxX());
      setState("pending");
      try {
        await onConfirm();
        setState("ok");
      } catch {
        setState("idle");
        setX(0);
      }
    } else {
      setX(0);
    }
  }

  const fill = tone === "emerald" ? "bg-emerald-600" : "bg-accent";
  const progress = maxX() > 0 ? x / maxX() : 0;

  return (
    <div
      ref={trackRef}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className={[
        "relative h-14 select-none overflow-hidden rounded-full border border-white/10 bg-white/[0.06] touch-none",
        className,
      ].filter(Boolean).join(" ")}
    >
      <div
        aria-hidden
        className={`absolute inset-y-0 left-0 transition-opacity ${fill} opacity-20`}
        style={{ width: `${progress * 100}%` }}
      />
      <span
        className={[
          "pointer-events-none absolute inset-0 flex items-center justify-center px-14 text-center text-[13px] font-medium",
          state === "ok" ? "text-emerald-400" : "text-white/65",
        ].join(" ")}
      >
        {state === "pending" ? pendingLabel : state === "ok" ? successLabel : children}
      </span>
      <div
        className={`absolute top-1.5 bottom-1.5 left-1.5 grid size-11 place-items-center rounded-full text-white shadow-lg transition-colors ${
          state === "ok" ? "bg-emerald-600" : fill
        }`}
        style={{ transform: `translateX(${x}px)` }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </div>
    </div>
  );
}
