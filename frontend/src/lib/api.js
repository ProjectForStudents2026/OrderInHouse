/* Клиент REST API «Ясный Дом».
   Все запросы идут на /api/* и проксируются Vite на FastAPI-бэкенд.
   Кука сессии (JWT в HttpOnly) отправляется автоматически (credentials: 'include'). */

const BASE = '/api'

function detailToMessage(detail) {
  if (!detail) return ''
  if (Array.isArray(detail)) return detail.map(d => d.msg || '').filter(Boolean).join('; ')
  if (typeof detail === 'string') return detail
  return ''
}

async function request(path, { method = 'GET', body, form } = {}) {
  const options = { method, credentials: 'include' }
  if (form) {
    options.body = form
  } else if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(BASE + path, options)
  } catch {
    throw new Error('Не удалось связаться с сервером. Проверьте, запущен ли бэкенд.')
  }

  const text = await res.text()
  let data = null
  if (text) {
    try { data = JSON.parse(text) } catch { data = text }
  }

  if (!res.ok) {
    throw new Error(detailToMessage(data?.detail) || `Ошибка запроса (${res.status})`)
  }
  return data
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  postForm: (path, form) => request(path, { method: 'POST', form })
}

/* Абсолютная ссылка на загруженный файл (проксируется через /uploads) */
export function fileUrl(url) {
  if (!url) return ''
  return url.startsWith('http') ? url : `/api${url}`
}
