/* Форматирование и общие утилиты (раздел 4 ТЗ: формат и единицы) */

export function rid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function nowISO() {
  return new Date().toISOString().slice(0, 16)
}

export function curMonth() {
  return new Date().toISOString().slice(0, 7)
}

/* Деньги: внутри храним копейки, на экран выводим рубли */
export function money(kop) {
  const rub = (kop || 0) / 100
  const hasCop = Math.round(kop) % 100 !== 0
  const s = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: hasCop ? 2 : 0,
    maximumFractionDigits: hasCop ? 2 : 0
  }).format(rub)
  return s + ' ₽'
}

/* Рубли (из формы) → копейки */
export function rubToKop(rub) {
  return Math.round((Number(rub) || 0) * 100)
}

/* Копейки → рубли (для формы) */
export function kopToRub(kop) {
  return (kop || 0) / 100
}

const MONTHS = ['', 'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
  'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']

/* '2026-12-05' или ISO → '05.12.2026' (+ время, если есть) */
export function formatDate(iso) {
  if (!iso) return '—'
  const [d, rest] = String(iso).split('T')
  const [y, m, day] = d.split('-')
  let out = `${day}.${m}.${y}`
  if (rest) out += ' ' + rest.slice(0, 5)
  return out
}

/* '2026-12' → 'декабрь 2026' */
export function formatMonth(m) {
  if (!m) return '—'
  const [y, mm] = m.split('-')
  return MONTHS[+mm] + ' ' + y
}

export function monthName(m) {
  return formatMonth(m)
}

/* Русское склонение: plural(2, ['новое','новых','новых']) */
export function plural(n, forms) {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return forms[2]
  if (b > 1 && b < 5) return forms[1]
  if (b === 1) return forms[0]
  return forms[2]
}

/* Статусы заявок */
export const TICKET_STATUSES = ['Отправлено', 'В работе', 'Завершено', 'Отклонено']

export const TICKET_CATEGORIES = ['Сантехника', 'Электрика', 'Лифт', 'Уборка', 'Аварийная ситуация', 'Прочее']

export function ticketColor(status) {
  return {
    'Отправлено': 'blue',
    'В работе': 'yellow',
    'Завершено': 'teal',
    'Отклонено': 'red'
  }[status] || 'gray'
}

/* Тип заявки */
export function ticketTypeLabel(type) {
  return type === 'emergency' ? 'Экстренная' : 'Плановая'
}

/* Статус жильца */
export function residentColor(status) {
  return { approved: 'teal', rejected: 'red', pending: 'yellow' }[status] || 'gray'
}

export function residentStatusLabel(status) {
  return { approved: 'Подтверждён', rejected: 'Отклонён', pending: 'На проверке' }[status] || '—'
}
