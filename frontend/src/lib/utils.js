
// Все даты и время — московские (Europe/Moscow, UTC+3), независимо от часового пояса браузера.
export const MSK_TIME_ZONE = 'Europe/Moscow'

function mskParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: MSK_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const get = t => parts.find(p => p.type === t).value
  return { y: get('year'), m: get('month'), d: get('day') }
}

export function today() {
  const { y, m, d } = mskParts()
  return `${y}-${m}-${d}`
}

export function curMonth() {
  const { y, m } = mskParts()
  return `${y}-${m}`
}

const MONTHS = ['', 'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
  'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']

export function formatDate(iso) {
  if (!iso) return '—'
  const [d, rest] = String(iso).split('T')
  const [y, m, day] = d.split('-')
  if (!rest) return `${day}.${m}.${y}` // чистая дата без времени — как есть
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return `${day}.${m}.${y} ${rest.slice(0, 5)}`
  // Дата-время переводим в МСК, каким бы ни был исходный сдвиг (+00:00, +03:00 и т.д.)
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: MSK_TIME_ZONE,
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(parsed).replace(',', '')
}

export function formatMonth(m) {
  if (!m) return '—'
  const [y, mm] = m.split('-')
  return MONTHS[+mm] + ' ' + y
}

export function timeAgo(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return formatDate(iso)
  const min = Math.floor((Date.now() - d.getTime()) / 60000)
  if (min < 1) return 'только что'
  if (min < 60) return `${min} мин назад`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours} ч назад`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'вчера'
  if (days < 7) return `${days} дн назад`
  return formatDate(iso)
}

export function monthName(m) {
  return formatMonth(m)
}

export function initials(fio) {
  const parts = String(fio || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase()
}

export function residentColor(status) {
  return { approved: 'teal', rejected: 'red', pending: 'yellow', blocked: 'dark' }[status] || 'gray'
}

export function residentStatusLabel(status) {
  return { approved: 'Подтверждён', rejected: 'Отклонён', pending: 'На проверке', blocked: 'Заблокирован' }[status] || '—'
}


export function rub(n) {
  return new Intl.NumberFormat('ru-RU').format(Math.round(n || 0)) + ' ₽'
}

export function treasuryState(amount, defaultHint = 'деньги дома с учётом платежей и работ') {
  const value = Math.max(0, Math.round(amount || 0))
  if (value === 0) {
    return {
      value,
      color: 'gray',
      badge: null,
      hint: 'средства пока не накоплены',
    }
  }
  return {
    value,
    color: 'teal',
    badge: null,
    hint: defaultHint,
  }
}

export const REQUEST_CATEGORIES = ['Сантехника', 'Электрика', 'Прочее']

export const REQUEST_STATUS_LABELS = { sent: 'Отправлено', in_progress: 'В работе', done: 'Завершено' }

export function requestStatusLabel(status) {
  return REQUEST_STATUS_LABELS[status] || status || '—'
}

export function requestStatusColor(status) {
  return { sent: 'blue', in_progress: 'yellow', done: 'teal' }[status] || 'gray'
}

export function workStatusLabel(status) {
  return status === 'completed' ? 'Выполнена' : 'Запланирована'
}

export function workStatusColor(status) {
  return status === 'completed' ? 'teal' : 'blue'
}
