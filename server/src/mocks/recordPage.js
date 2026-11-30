// Renders the tiny "source application" page a task link opens, standing in
// for the real CRM or Helpdesk screen for that record.
export function renderRecordPage({ appName, accent, heading, reference, fields }) {
  const rows = fields
    .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${formatValue(value)}</dd>`)
    .join('')

  return page(
    `${reference} · ${appName}`,
    accent,
    `<header><span class="app">${escapeHtml(appName)}</span><span class="ref">${escapeHtml(reference)}</span></header>
     <h1>${escapeHtml(heading)}</h1>
     <dl>${rows}</dl>
     <p class="note">Mock ${escapeHtml(appName)} record page opened from the Employee Task Dashboard.</p>`,
  )
}

export function renderNotFoundPage({ appName, accent, reference }) {
  return page(
    `Not found · ${appName}`,
    accent,
    `<header><span class="app">${escapeHtml(appName)}</span></header>
     <h1>Record not found</h1>
     <p>No record with reference <strong>${escapeHtml(reference)}</strong> exists in ${escapeHtml(appName)}.</p>`,
  )
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// Dates are sent as <time> elements and localised by the browser, so they show
// in the viewer's time zone rather than the server's.
function formatValue(value) {
  if (value instanceof Date) return `<time datetime="${value.toISOString()}">${value.toISOString()}</time>`
  if (value === null || value === undefined || value === '') return '<span class="muted">None</span>'
  return escapeHtml(value)
}

function page(title, accent, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #0f172a; background: #f8fafc; }
  main { max-width: 640px; margin: 48px auto; padding: 32px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; border-top: 4px solid ${accent}; }
  header { display: flex; justify-content: space-between; color: #475569; font-size: 14px; }
  .app { font-weight: 600; color: ${accent}; }
  h1 { font-size: 24px; line-height: 1.3; margin: 16px 0 24px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 8px 24px; margin: 0; }
  dt { color: #475569; }
  dd { margin: 0; }
  .muted, .note { color: #64748b; }
  .note { margin-top: 32px; font-size: 14px; }
  @media (max-width: 680px) { main { margin: 0; border-radius: 0; padding: 24px 16px; } }
</style>
</head>
<body><main>${body}</main>
<script>
  for (const el of document.querySelectorAll('time')) {
    el.textContent = new Date(el.dateTime).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  }
</script>
</body>
</html>`
}
