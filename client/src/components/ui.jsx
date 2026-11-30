// Small shared building blocks, so buttons, badges and alerts look the same everywhere.

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'

export function Button({ className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${className}`}
      {...props}
    />
  )
}

export function Badge({ className = '', children }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  )
}

const ALERT_TONES = {
  warning: 'border-amber-300 bg-amber-50 text-amber-950',
  danger: 'border-red-300 bg-red-50 text-red-950',
}

export function Alert({ tone = 'warning', icon: Icon, title, action, children }) {
  return (
    <div role="alert" className={`flex flex-col gap-3 rounded-lg border p-4 text-sm sm:flex-row sm:items-start ${ALERT_TONES[tone]}`}>
      <div className="flex flex-1 gap-3">
        {Icon && <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />}
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <div className="mt-1">{children}</div>
        </div>
      </div>
      {action}
    </div>
  )
}
