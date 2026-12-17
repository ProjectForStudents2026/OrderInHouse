import { api } from './api.js'

// Проверка телефона и электронной почты через DaData (эндпоинты бэкенда
// /address/verify-phone и /address/verify-email). Результаты кэшируются
// по значению, чтобы не дёргать платный API повторно при отправке формы.
const cache = new Map()

async function verify(kind, param, value) {
  const key = `${kind}:${value.trim().toLowerCase()}`
  if (cache.has(key)) return cache.get(key)
  let result = null
  try {
    result = await api.get(`/address/verify-${kind}?${param}=${encodeURIComponent(value.trim())}`)
  } catch {
    result = null
  }
  cache.set(key, result)
  return result
}

export function verifyPhone(value) {
  return verify('phone', 'phone', value)
}

export function verifyEmail(value) {
  return verify('email', 'email', value)
}

// Текст ошибки по результату проверки или '' если всё корректно.
// При сетевой ошибке (result === null) не блокируем: сервер перепроверит при отправке.
export function contactError(kind, result) {
  if (!result || result.valid) return ''
  if (kind === 'email' && result.qc === 3) return 'Одноразовые адреса электронной почты не допускаются'
  return kind === 'phone'
    ? 'Некорректный номер телефона'
    : 'Некорректный адрес электронной почты'
}
