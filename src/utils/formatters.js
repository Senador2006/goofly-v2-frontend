export function formatDate(dateStr) {
  if (!dateStr) return ''
  const calendar = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr))
  if (calendar) {
    const [, year, month, day] = calendar
    const date = new Date(`${year}-${month}-${day}T12:00:00Z`)
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateStr) return ''
    return `${day}/${month}/${year.slice(-2)}`
  }
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
}

export function formatDateRange(start, end) {
  if (!start || !end) return ''
  const first = formatDate(start)
  const last = formatDate(end)
  return first && last ? `${first} - ${last}` : ''
}
