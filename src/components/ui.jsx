export function Button({ variant = 'ghost', className = '', ...props }) {
  const styles = {
    primary: 'bg-work text-ink hover:brightness-110 font-semibold',
    ghost: 'bg-panel text-bone hover:bg-line border border-line',
    quiet: 'text-dust hover:text-bone hover:bg-panel',
    danger: 'bg-work/15 text-work hover:bg-work/25 border border-work/40',
  }
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bone ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

export function Card({ className = '', ...props }) {
  return <div className={`rounded-2xl border border-line bg-canvas p-5 ${className}`} {...props} />
}

export function SectionTitle({ children, hint }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-dust">{children}</h2>
      {hint && <span className="text-xs text-dust">{hint}</span>}
    </div>
  )
}

/** Row of mutually exclusive options. */
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-ink p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex-1 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition ${
            value === o.id ? 'bg-bone text-ink font-semibold' : 'text-dust hover:text-bone'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** − value + control for small numeric settings. */
export function Stepper({ value, onChange, min, max, step = 1, format = (v) => v, label }) {
  const clamp = (v) => Math.min(max, Math.max(min, v))
  return (
    <div className="flex items-center gap-2" aria-label={label}>
      <button
        type="button"
        aria-label={`${label} azalt`}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
        className="h-10 w-10 rounded-xl border border-line bg-panel text-lg hover:bg-line disabled:opacity-30"
      >
        −
      </button>
      <span className="tabular min-w-[5.5rem] text-center font-display text-3xl leading-none tracking-wide">
        {format(value)}
      </span>
      <button
        type="button"
        aria-label={`${label} artır`}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}
        className="h-10 w-10 rounded-xl border border-line bg-panel text-lg hover:bg-line disabled:opacity-30"
      >
        +
      </button>
    </div>
  )
}

const LEVEL_STYLES = {
  easy: 'bg-rest/15 text-rest',
  medium: 'bg-prep/15 text-prep',
  hard: 'bg-work/15 text-work',
}

export function LevelBadge({ level, children }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${LEVEL_STYLES[level]}`}>
      {children}
    </span>
  )
}

export function Modal({ title, children, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(e) => e.key === 'Escape' && onClose?.()}
    >
      <div className="w-full max-w-md rounded-3xl border border-line bg-canvas p-6 shadow-2xl">
        <h2 className="mb-4 font-display text-4xl tracking-wide">{title}</h2>
        {children}
      </div>
    </div>
  )
}
