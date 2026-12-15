import { IconAlertTriangle, IconTool, IconCreditCard, IconSpeakerphone, IconArrowRight, IconPhone, IconMail } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub } from '../../lib/utils.js'
import { useApi } from '../../lib/useApi.js'

function Spinner({ className = '' }) {
  return <span className={`inline-block size-5 animate-spin rounded-full border-2 border-teal-2 border-t-teal-6 ${className}`} />
}

export default function Dashboard({ onGoRequests, onGoNews, onGoPayments }) {
  const { user } = useApp()

  const { data: announcements, loading: loadingA } = useApi('/announcements')
  const { data: finance } = useApi('/me/finance')
  const { data: chat } = useApi('/chat')
  const news = (announcements || []).slice(0, 3)
  const due = finance?.amount_due || 0
  const contact = chat?.contact || {}
  const hasContact = contact.phone || contact.email

  return (
    <div className="space-y-5">
      <section className="hero-card rounded-lg border border-border p-5 transition duration-200 ease-out hover:-translate-y-1 hover:border-teal-4 hover:shadow-[0_18px_40px_-22px_rgba(0,0,0,0.42)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[26px] leading-[1.1] font-extrabold tracking-[-0.02em]">Здравствуйте, {user.fio}</h1>
            <p className="text-sm text-dimmed">Квартира {user.apartment} · {user.houseAddress}</p>
          </div>
          <span className="flex size-[54px] shrink-0 items-center justify-center rounded-full bg-teal-light text-teal-6 transition-transform duration-150 hover:scale-105">
            <IconTool size={28} />
          </span>
        </div>
      </section>

      {user.status === 'pending' && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-4 bg-yellow-light px-4 py-3 text-sm text-yellow-9">
          <IconAlertTriangle size={18} className="shrink-0" />
          <span>Ваша регистрация ещё не подтверждена управляющей компанией.</span>
        </div>
      )}

      {hasContact && (
        <section className="yd-card rounded-lg p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-bold">Для связи с УК</p>
              <p className="text-xs text-dimmed">
                Вопрос по почте или телефону{contact.fio ? ` · ${contact.fio}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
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
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={onGoRequests}
          className="flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-red-6 px-4 py-2.5 text-center text-sm leading-snug font-semibold text-white transition duration-150 ease-out hover:-translate-y-0.5 hover:bg-red-7 hover:shadow-[0_10px_22px_-12px_rgba(0,0,0,0.55)] active:translate-y-0 active:shadow-none"
        >
          <IconTool size={20} />
          <span>Вызвать мастера</span>
        </button>
        <button
          type="button"
          onClick={onGoPayments}
          className={`flex min-h-[42px] items-center justify-center gap-2 rounded-md px-4 py-2.5 text-center text-sm leading-snug font-semibold transition duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-12px_rgba(0,0,0,0.55)] active:translate-y-0 active:shadow-none ${
            due > 0
              ? 'bg-linear-to-br from-teal-6 to-cyan-6 text-white hover:brightness-105'
              : 'bg-teal-light text-teal-6 hover:bg-teal-light-hover'
          }`}
        >
          <IconCreditCard size={20} />
          <span>{due > 0 ? `Оплатить ${rub(due)}` : 'Оплата услуг'}</span>
        </button>
      </div>

      <section className="yd-card rounded-lg p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-[30px] items-center justify-center rounded-md bg-grape-light text-grape-6 transition-transform duration-150 hover:scale-105">
              <IconSpeakerphone size={18} />
            </span>
            <span className="font-bold">Объявления</span>
          </div>
          <button
            type="button"
            onClick={onGoNews}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-teal-6 transition duration-150 hover:translate-x-0.5 hover:bg-teal-light"
          >
            Все новости <IconArrowRight size={15} />
          </button>
        </div>
        {loadingA ? (
          <div className="flex justify-center py-4"><Spinner /></div>
        ) : news.length === 0 ? (
          <p className="text-sm text-dimmed">Пока нет объявлений</p>
        ) : (
          <div className="space-y-3">
            {news.map(a => (
              <article key={a.id} className="yd-card rounded-md p-4">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-teal-light px-1.5 py-0.5 text-[11px] font-semibold text-teal-6">Новость</span>
                  <span className="font-semibold">{a.title}</span>
                </div>
                <p className="text-sm">{a.body}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
