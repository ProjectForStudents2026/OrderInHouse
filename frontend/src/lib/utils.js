
export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function curMonth() {
  return new Date().toISOString().slice(0, 7)
}

const MONTHS = ['', 'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
  'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']

export function formatDate(iso) {
  if (!iso) return '—'
  const [d, rest] = String(iso).split('T')
  const [y, m, day] = d.split('-')
  let out = `${day}.${m}.${y}`
  if (rest) out += ' ' + rest.slice(0, 5)
  return out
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
  const value = Math.round(amount || 0)
  if (value < 0) {
    return {
      value,
      isDeficit: true,
      color: 'red',
      badge: 'Дефицит',
      hint: `дефицит ${rub(Math.abs(value))} — списания заблокированы до пополнения`,
    }
  }
  if (value === 0) {
    return {
      value,
      isDeficit: false,
      color: 'gray',
      badge: null,
      hint: 'средства пока не накоплены',
    }
  }
  return {
    value,
    isDeficit: false,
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
