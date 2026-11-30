import { hasActiveFilters, STATUS_FILTERS, UNASSIGNED } from '../lib/filters.js'
import { Button, focusRing } from './ui.jsx'

export function FilterBar({ employees, filters, onChange, onClear, shownCount, totalCount }) {
  const update = (key) => (event) => onChange({ ...filters, [key]: event.target.value })

  return (
    <section
      aria-label="Filters"
      className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <Select id="employee-filter" label="Employee" value={filters.employee} onChange={update('employee')}>
        <option value="all">All employees</option>
        {employees.map((employee) => (
          <option key={employee.id} value={employee.id}>
            {employee.name}
          </option>
        ))}
        <option value={UNASSIGNED}>Unassigned</option>
      </Select>

      <Select id="status-filter" label="Status" value={filters.status} onChange={update('status')}>
        {STATUS_FILTERS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <div className="flex items-center justify-between gap-3 sm:ml-auto">
        <p className="text-sm text-slate-600" aria-live="polite">
          Showing <strong className="font-semibold text-slate-900">{shownCount}</strong> of {totalCount} tasks
        </p>
        {hasActiveFilters(filters) && <Button onClick={onClear}>Clear filters</Button>}
      </div>
    </section>
  )
}

function Select({ id, label, children, ...props }) {
  return (
    <div className="flex flex-col gap-1.5 sm:w-56">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={id}
        className={`h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs ${focusRing}`}
        {...props}
      >
        {children}
      </select>
    </div>
  )
}
