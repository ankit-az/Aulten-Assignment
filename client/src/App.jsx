import { CircleAlert, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { FilterBar } from './components/FilterBar.jsx'
import { Header } from './components/Header.jsx'
import { OutageSimulator } from './components/OutageSimulator.jsx'
import { EmptyState, ErrorState, LoadingState } from './components/States.jsx'
import { Summary } from './components/Summary.jsx'
import { TaskList } from './components/TaskList.jsx'
import { Alert, Button } from './components/ui.jsx'
import { useTasks } from './hooks/useTasks.js'
import { DEFAULT_FILTERS, filterTasks, hasActiveFilters } from './lib/filters.js'
import { formatTime, sentence } from './lib/format.js'

export default function App() {
  const { data, error, isLoading, reload } = useTasks()
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const clearFilters = () => setFilters(DEFAULT_FILTERS)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header data={data} isLoading={isLoading} onRefresh={reload} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {data ? (
          <Dashboard
            data={data}
            refreshError={error}
            filters={filters}
            onFiltersChange={setFilters}
            onClearFilters={clearFilters}
            onRetry={reload}
          />
        ) : error ? (
          <ErrorState error={error} isLoading={isLoading} onRetry={reload} />
        ) : (
          <LoadingState />
        )}
        <OutageSimulator onChange={reload} />
      </main>
    </div>
  )
}

function Dashboard({ data, refreshError, filters, onFiltersChange, onClearFilters, onRetry }) {
  const visibleTasks = filterTasks(data.tasks, filters)
  // Deadlines are described relative to when the server ranked the tasks, so
  // "Overdue by 2h" always agrees with the priority it produced.
  const now = new Date(data.generatedAt)
  const failedSources = data.sources.filter((source) => !source.ok)
  const retryButton = <Button onClick={onRetry}>Try again</Button>

  return (
    <>
      {refreshError && (
        <Alert tone="danger" icon={CircleAlert} title="Couldn’t refresh tasks" action={retryButton}>
          {sentence(refreshError.message)} Showing the tasks loaded at {formatTime(data.generatedAt)}.
        </Alert>
      )}
      {failedSources.length > 0 && (
        <Alert tone="warning" icon={TriangleAlert} title="Some tasks are missing" action={retryButton}>
          <ul className="space-y-0.5">
            {failedSources.map((source) => (
              <li key={source.id}>
                {sentence(source.error)} {source.name} tasks are not shown until it is back.
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <Summary tasks={visibleTasks} now={now} />

      <FilterBar
        employees={data.employees}
        filters={filters}
        onChange={onFiltersChange}
        onClear={onClearFilters}
        shownCount={visibleTasks.length}
        totalCount={data.tasks.length}
      />

      {visibleTasks.length > 0 ? (
        <TaskList tasks={visibleTasks} now={now} />
      ) : (
        <EmptyState filtered={hasActiveFilters(filters)} onClear={onClearFilters} />
      )}
    </>
  )
}
