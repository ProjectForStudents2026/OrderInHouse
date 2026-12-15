import { useEffect, useRef, useState } from 'react'
import {
  IconSend, IconAlertTriangle, IconPhone, IconMail, IconMessage2, IconInfoCircle
} from '@tabler/icons-react'
import { api } from '../../lib/api.js'
import { useApp } from '../../context/AppContext.jsx'
import { timeAgo } from '../../lib/utils.js'

function Spinner({ className = '' }) {
  return <span className={`inline-block size-5 animate-spin rounded-full border-2 border-teal-2 border-t-teal-6 ${className}`} />
}

export default function Chat() {
  const { toast } = useApp()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const viewport = useRef(null)

  async function load(silent = false) {
    if (!silent) setLoading(true)
    try {
      const res = await api.get('/chat')
      setData(res)
      setError('')
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const timer = setInterval(() => load(true), 10000)
    return () => clearInterval(timer)
  }, [])

  const messages = data?.messages || []
  const status = data?.status || 'none'
  const contact = data?.contact || {}
  const closed = status === 'closed'
  const notStarted = status === 'none'
  const canWrite = !closed && !notStarted

  useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight
  }, [messages.length, loading])

  async function send(e) {
    e?.preventDefault()
    const message = text.trim()
    if (!message || sending || !canWrite) return
    setSending(true)
    try {
      setData(await api.post('/chat/messages', { text: message }))
      setText('')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSending(false)
    }
  }

  const hasContact = contact.phone || contact.email

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-bold">Чат</h2>
        {!notStarted && (
          <span className={`rounded px-2 py-0.5 text-xs font-semibold ${closed ? 'bg-gray-light text-gray-7' : 'bg-teal-light text-teal-6'}`}>
            {closed ? 'Закрыт' : 'Открыт'}
          </span>
        )}
      </div>

      <section className="yd-card rounded-md p-4">
        <div className={`flex items-center gap-2 ${hasContact ? 'mb-3' : ''}`}>
          <span className="flex size-[30px] items-center justify-center rounded-md bg-teal-light text-teal-6">
            <IconMessage2 size={18} />
          </span>
          <span className="font-bold">Для связи</span>
        </div>
        {hasContact ? (
          <div className="space-y-1">
            {contact.fio && <p className="text-sm">Представитель УК: {contact.fio}</p>}
            <div className="flex flex-wrap gap-5">
              {contact.phone && (
                <a
                  href={`tel:${String(contact.phone).replace(/[^\d+]/g, '')}`}
                  className="flex items-center gap-1.5 text-sm text-anchor transition-transform duration-150 hover:translate-x-0.5"
                >
                  <IconPhone size={16} /> {contact.phone}
                </a>
              )}
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-center gap-1.5 text-sm text-anchor transition-transform duration-150 hover:translate-x-0.5"
                >
                  <IconMail size={16} /> {contact.email}
                </a>
              )}
            </div>
            <p className="text-xs text-dimmed">
              Позвоните или напишите на почту, если вопрос не требует переписки в чате.
            </p>
          </div>
        ) : (
          <p className="text-sm text-dimmed">Контакты УК пока не заполнены.</p>
        )}
      </section>

      <section className="yd-card rounded-md p-5">
        {loading ? (
          <div className="flex justify-center py-8"><Spinner className="size-8" /></div>
        ) : error ? (
          <div className="flex items-center gap-2 rounded-md border border-red-4 bg-red-light px-4 py-3 text-sm text-red-9">
            <IconAlertTriangle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <>
            <div ref={viewport} className="max-h-[380px] overflow-y-auto">
              {messages.length === 0 ? (
                <div className="flex items-start gap-2 rounded-md bg-surface-hover px-4 py-3 text-sm text-dimmed">
                  <IconInfoCircle size={16} className="mt-0.5 shrink-0" />
                  <span>Переписку начинает управляющая компания. Дождитесь сообщения от УК — после этого вы сможете ответить.</span>
                </div>
              ) : (
                <div className="space-y-3 pr-2">
                  {messages.map(m => (
                    <div key={m.id} className={`flex ${m.sender === 'resident' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-md px-3 py-2 ${m.sender === 'resident' ? 'bg-teal-6 text-white' : 'bg-surface-hover text-text'}`}>
                        <p className={`mb-0.5 text-xs ${m.sender === 'resident' ? 'text-teal-1' : 'text-dimmed'}`}>
                          {m.sender_name || (m.sender === 'resident' ? 'Вы' : 'УК')} · {timeAgo(m.created_at)}
                        </p>
                        <p className="text-sm whitespace-pre-line">{m.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {closed && (
              <div className="mt-4 flex items-start gap-2 rounded-md bg-surface-hover px-4 py-3 text-sm text-dimmed">
                <IconInfoCircle size={16} className="mt-0.5 shrink-0" />
                <span>Чат закрыт управляющей компанией.</span>
              </div>
            )}

            <form onSubmit={send} className="mt-3">
              <div className="flex items-end gap-2">
                <input
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder={closed ? 'Чат закрыт' : notStarted ? 'Дождитесь сообщения от УК' : 'Напишите сообщение…'}
                  disabled={!canWrite || sending}
                  aria-label="Сообщение управляющей компании"
                  className="min-w-0 flex-1 rounded-md border border-border bg-body px-3 py-2 text-sm outline-none transition duration-150 focus:border-teal-6 focus:ring-2 focus:ring-teal-2 disabled:cursor-not-allowed disabled:bg-surface-hover disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!canWrite || sending}
                  className="flex shrink-0 items-center gap-1.5 rounded-md bg-teal-6 px-4 py-2 text-sm font-semibold text-white transition duration-150 ease-out hover:-translate-y-0.5 hover:bg-teal-7 hover:shadow-[0_10px_22px_-12px_rgba(0,0,0,0.55)] active:translate-y-0 active:shadow-none disabled:translate-y-0 disabled:bg-teal-6 disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:shadow-none"
                >
                  {sending ? <Spinner className="size-4 border-white/40 border-t-white" /> : <IconSend size={16} />}
                  <span>Отправить</span>
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  )
}
