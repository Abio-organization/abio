// Escape CSV fields and neutralise spreadsheet formula prefixes on user input.
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const raw = String(value)
          const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw
          return '"' + safe.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
  const href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = href
  link.download = name + '.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(href), 1000)
}