const DAY = 24 * 60 * 60 * 1000

// Headline counts for the tasks currently on screen.
export function summarize(tasks, now) {
  const open = tasks.filter((task) => task.status !== 'done')
  const msLeft = (task) => Date.parse(task.dueAt) - now.getTime()

  return {
    open: open.length,
    overdue: open.filter((task) => task.dueAt && msLeft(task) < 0).length,
    dueSoon: open.filter((task) => task.dueAt && msLeft(task) >= 0 && msLeft(task) <= DAY).length,
    urgent: open.filter((task) => task.priority.level === 'urgent').length,
  }
}
