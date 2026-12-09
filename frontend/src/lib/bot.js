/* Логика ИИ-бота «Ясный Дом» (UC-4). Демо-версия работает по правилам. */

import { money } from './utils.js'
import { treasury, getHouse, servicesForHouse, worksForHouse, announcementsForHouse } from './db.js'

/* В демо-версии бот «настроен» — работает по правилам.
   В реальной системе здесь проверяется наличие ключа/прокси (задача B9). */
export const BOT_CONFIGURED = true

export function botAnswer(question, db, houseId) {
  const s = question.toLowerCase()
  const has = (...w) => w.some(x => s.includes(x))

  const house = getHouse(db, houseId)
  const kazna = treasury(db, houseId)
  const services = servicesForHouse(db, houseId)
  const works = worksForHouse(db, houseId)
  const list = announcementsForHouse(db, houseId)

  if (has('касс', 'казна', 'казн', 'сколько денег', 'денег', 'баланс', 'остаток'))
    return `Сейчас казна дома «${house?.address}» составляет ${money(kazna)}.`

  if (has('расход', 'издержк', 'статьи', 'трат', 'услуг'))
    return 'Статьи расходов дома:\n' + services.map(e =>
      `• ${e.name} — ${money(e.cost + e.margin)} (себестоимость ${money(e.cost)} + маржа ${money(e.margin)})`
    ).join('\n')

  if (has('маржа', 'накрутк', 'комисси'))
    return `Маржа УК фиксированная — ${house?.ukMarginPercent}%. Скрытых комиссий нет.`

  if (has('план', 'работ', 'график', 'ремонт'))
    return 'Планируемые работы:\n' + (works.length
      ? works.filter(w => w.status !== 'done').map(w => `• ${w.date} — ${w.title} (${money(w.cost)})`).join('\n')
      : 'нет запланированных работ.')

  if (has('взнос', 'оплат', 'платеж', 'сколько платить', 'квартплат'))
    return `Ежемесячный взнос — ${money(house?.monthlyFee || 0)} с квартиры.`

  if (has('доход', 'поступлен', 'приход'))
    return `Доход дома за месяц: ${house?.apartments} кв. × ${money(house?.monthlyFee || 0)} = ${money((house?.apartments || 0) * (house?.monthlyFee || 0))}.`

  if (has('объявлен', 'новост'))
    return 'Последние объявления:\n' + list.slice(0, 3).map(a => `• ${a.title} (${a.date})`).join('\n')

  if (has('привет', 'здравств', 'hi', 'hello'))
    return 'Здравствуйте! Спросите меня о казне дома, расходах, марже или планируемых работах.'

  return 'Я могу рассказать о казне дома, доходах и расходах, марже УК, услугах и планируемых работах. Например: «Сколько денег в кассе?»'
}

export const BOT_GREETING =
  'Здравствуйте! Я финансовый помощник дома. Спросите меня о казне, расходах или планируемых работах.\nНапример: «Сколько денег в кассе?»'
