import type { ReactNode } from "react";

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}): JSX.Element {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.26em] text-[color:var(--accent-gold-soft)]">{eyebrow}</p> : null}
        <h2 className="text-xl font-semibold tracking-tight text-zinc-50">{title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-[color:var(--text-secondary)]">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({
  title,
  subtitle,
  actions,
  className,
  children
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <section className={cx("command-panel p-4", className)}>
      {title || subtitle || actions ? (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title ? <h3 className="text-sm font-semibold text-zinc-100">{title}</h3> : null}
            {subtitle ? <p className="mt-0.5 text-xs text-[color:var(--text-muted)]">{subtitle}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function MetricTile({
  label,
  value,
  detail,
  tone = "neutral"
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "neutral" | "primary" | "gold" | "success" | "warning" | "error" | "info";
}): JSX.Element {
  const tones = {
    neutral: "bg-[color:var(--surface-2)]",
    primary: "bg-[color:var(--accent-primary)]",
    gold: "bg-[color:var(--accent-gold)]",
    success: "bg-[color:var(--success)]",
    warning: "bg-[color:var(--warning)]",
    error: "bg-[color:var(--error)]",
    info: "bg-[color:var(--info)]"
  };

  return (
    <div className="command-panel-2 p-3">
      <div className="flex items-center gap-2">
        <span className={cx("h-1.5 w-1.5 rounded-full", tones[tone])} />
        <span className="text-[11px] uppercase tracking-[0.16em] text-[color:var(--text-muted)]">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums text-zinc-50">{value}</div>
      {detail ? <p className="mt-1 text-xs text-[color:var(--text-secondary)]">{detail}</p> : null}
    </div>
  );
}

export function StatusPill({
  children,
  tone = "neutral"
}: {
  children: ReactNode;
  tone?: "neutral" | "primary" | "success" | "warning" | "error" | "info";
}): JSX.Element {
  const tones = {
    neutral: "border-white/8 bg-white/[0.045] text-zinc-300",
    primary: "border-[#c12b4a]/30 bg-[#8e1f35]/22 text-rose-100",
    success: "border-[#3fa36a]/30 bg-[#3fa36a]/16 text-emerald-100",
    warning: "border-[#e0a03a]/35 bg-[#e0a03a]/16 text-amber-100",
    error: "border-[#d6455d]/35 bg-[#d6455d]/18 text-rose-100",
    info: "border-[#5b7fff]/35 bg-[#5b7fff]/16 text-blue-100"
  };

  return (
    <span className={cx("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", tones[tone])}>
      {children}
    </span>
  );
}
