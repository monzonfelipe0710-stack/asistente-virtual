import { useEffect, useRef, useState } from "react";

// eslint-disable-next-line react-refresh/only-export-components
export function useReducedMotion() {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function CountUp({ value, duration = 550, className = "" }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (reduceMotion) {
      fromRef.current = value;
      return;
    }
    const start = performance.now();
    const from = fromRef.current;
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduceMotion]);

  return <span className={className}>{display}</span>;
}

const TONES = {
  brand: "bg-brand-deep/10 text-brand-deep",
  ok: "bg-ok/10 text-ok",
  warn: "bg-warn/10 text-warn",
  bad: "bg-bad/10 text-bad",
  info: "bg-info/10 text-info",
  muted: "bg-muted/10 text-muted",
};

export function StatCard({ label, value, icon, tone = "brand", hint, delay = 0, suffix = "" }) {
  return (
    <div
      className="card-interactive p-5 animate-list-item"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-muted m-0 truncate">{label}</p>
          <p className="mt-2 text-3xl font-bold text-ink leading-none">
            {typeof value === "number" ? <CountUp value={value} /> : value}
            {suffix && typeof value === "number" && <span className="text-xl font-semibold text-muted ml-1">{suffix}</span>}
          </p>
          {hint && <p className="text-xs text-faint mt-1.5 m-0">{hint}</p>}
        </div>
        {icon && (
          <div className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${TONES[tone] || TONES.brand}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8 border-b border-line/70 pb-8">
      <div className="min-w-0">
        <h1 className="display-3 text-ink m-0 uppercase">{title}</h1>
        {description && <p className="text-[15px] leading-relaxed text-muted mt-3 m-0 max-w-2xl">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const statusStyles = {
  Ingresado: "bg-info/10 text-info",
  "En proceso": "bg-warn/10 text-warn",
  Observado: "bg-bad/10 text-bad",
  Finalizado: "bg-ok/10 text-ok",
};

// eslint-disable-next-line react-refresh/only-export-components
export const priorityStyles = {
  Alta: "bg-bad/10 text-bad",
  Normal: "bg-brand/10 text-brand",
  Baja: "bg-muted/10 text-muted",
};

export function StatusPill({ status, dot = true, className = "" }) {
  const live = status === "En proceso" || status === "Ingresado";
  return (
    <span className={`badge ${statusStyles[status] || "bg-mist text-muted"} ${className}`}>
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full bg-current ${live ? "dot-ping" : ""}`}
        />
      )}
      {status}
    </span>
  );
}

export function PriorityDot({ priority }) {
  const colors = { Alta: "bg-bad", Normal: "bg-brand", Baja: "bg-muted" };
  return (
    <span
      className={`inline-block w-2.5 h-2.5 rounded-full ${colors[priority] || "bg-muted"}`}
      title={`Prioridad ${priority}`}
    />
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      {icon && <div className="text-5xl mb-3 opacity-80">{icon}</div>}
      <h3 className="text-base font-semibold text-ink m-0">{title}</h3>
      {description && (
        <p className="text-sm text-muted mt-1.5 max-w-sm m-0">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, label = "Filtros" }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 p-1 rounded-xl bg-mist/70 border border-line w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={`inline-flex items-center gap-2 min-h-10 px-3.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
            value === tab.value
              ? "bg-paper text-ink shadow-sm border border-line"
              : "text-muted hover:text-ink hover:bg-paper/60 border border-transparent"
          }`}
        >
          {tab.label}
          {tab.count != null && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${value === tab.value ? "bg-brand text-paper" : "bg-ink/5 text-muted"}`}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Badge({ children, tone = "bg-mist text-muted" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function SearchInput({ value, onChange, placeholder = "Buscar…", id = "admin-search", label = "Buscar" }) {
  return (
    <div className="relative w-full sm:w-72">
      <label htmlFor={id} className="sr-only">{label}</label>
      <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="input-field pl-9 text-sm"
      />
    </div>
  );
}

export function KeyValue({ label, value, className = "" }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint m-0">{label}</dt>
      <dd className="text-xs font-medium text-ink m-0 text-right">{value ?? "—"}</dd>
    </div>
  );
}

export function Avatar({ name = "", size = "md" }) {
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
  };
  return (
    <span className={`grid place-items-center rounded-xl bg-brand-deep text-paper font-bold uppercase shrink-0 ${sizes[size] || sizes.md}`}>
      {name?.trim()?.[0] || "?"}
    </span>
  );
}

export function PanelCard({ title, description, action, children, className = "" }) {
  return (
    <section className={`card card-border p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-ink m-0">{title}</h2>}
            {description && <p className="text-[11px] text-muted m-0 mt-1">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, htmlFor, hint, error, children }) {
  return (
    <div>
      {label && <label htmlFor={htmlFor} className="text-xs font-medium text-muted mb-1 block">{label}</label>}
      {children}
      {error ? <p className="text-[10px] text-bad mt-1 m-0">{error}</p> : hint ? <p className="text-[10px] text-faint mt-1 m-0">{hint}</p> : null}
    </div>
  );
}

export function BarRow({ label, value, max, suffix = "" }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 4 : 0) : 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <span className="text-xs text-ink truncate">{label}</span>
        <span className="text-xs font-semibold text-muted shrink-0">{value}{suffix}</span>
      </div>
      <div className="h-2 rounded-full bg-mist overflow-hidden">
        <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
