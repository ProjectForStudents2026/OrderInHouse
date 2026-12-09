import { rid, today } from './utils.js'

export const LS_KEY = 'yasny_dom_db_v5'
export const START_TREASURY = 2500000 /* 25 000 ₽ в копейках */

/* Стандартный набор услуг — копируется каждому новому дому (раздел 10 ТЗ) */
export const SERVICES_TEMPLATE = [
  { name: 'Уборка территории', cost: 400000, margin: 40000, contractor: 'Подрядчик «Чистый двор»' },
  { name: 'Вывоз мусора', cost: 500000, margin: 50000, contractor: 'Подрядчик «ЭкоМусор»' },
  { name: 'Обслуживание лифта', cost: 600000, margin: 60000, contractor: 'Слесарь А. Н.' }
]

/* Дом УК: адрес, число квартир, взнос и маржа. Суммы — в копейках */
export function newHouse({ address, apartments, monthlyFee, ukMarginPercent }) {
  return {
    id: rid(),
    address: String(address).trim(),
    apartments: Number(apartments) || 0,
    monthlyFee: Number(monthlyFee) || 0,        // копейки
    ukMarginPercent: Number(ukMarginPercent) || 0,
    createdAt: today()
  }
}

/* Квартиры дома — список номеров 1…N */
export function houseApartments(house) {
  const n = house ? house.apartments : 0
  return Array.from({ length: n }, (_, i) => String(i + 1))
}

function servicesFor(houseId) {
  return SERVICES_TEMPLATE.map(s => ({
    id: rid(), houseId, name: s.name, cost: s.cost, margin: s.margin, contractor: s.contractor
  }))
}

/* Набор услуг для только что созданного дома (раздел 10 ТЗ) */
export function servicesTemplateFor(houseId) {
  return servicesFor(houseId)
}

/* Демонстрационные данные — два дома: ул. Садовая, 7 и 9 (раздел 11 ТЗ) */
export function seedDB() {
  const h7 = newHouse({ address: 'ул. Садовая, 7', apartments: 5, monthlyFee: 500000, ukMarginPercent: 5 })
  const h9 = newHouse({ address: 'ул. Садовая, 9', apartments: 8, monthlyFee: 450000, ukMarginPercent: 5 })

  const demo = [
    'Иванов Иван Иванович', 'Петрова Анна Сергеевна', 'Смирнов Олег Петрович',
    'Кузнецова Мария Леонидовна', 'Соколов Дмитрий Андреевич', 'Белова Ольга Никитична',
    'Захаров Артём Дмитриевич', 'Морозов Пётр Ильич'
  ]

  const residents = []
  /* Дом №7 — 5 квартир, все одобрены */
  for (let i = 1; i <= 5; i++) {
    residents.push({
      id: rid(), houseId: h7.id, apartment: String(i), fio: demo[i - 1],
      password: 'demo1234', status: 'approved', receipt: i !== 5, createdAt: '2026-11-' + String(10 + i).padStart(2, '0')
    })
  }
  /* Дом №9 — 8 квартир: кв. 1–6 одобрены, кв. 7–8 на проверке */
  for (let i = 1; i <= 8; i++) {
    residents.push({
      id: rid(), houseId: h9.id, apartment: String(i), fio: demo[i - 1],
      password: 'demo1234', status: i <= 6 ? 'approved' : 'pending',
      receipt: i % 2 === 1, createdAt: '2026-12-' + String(i).padStart(2, '0')
    })
  }

  const payments = []
  /* Дом №7 — оплатили кв. 1,2,3 (3 из 5) */
  for (const a of ['1', '2', '3']) {
    payments.push({ id: rid(), houseId: h7.id, apartment: a, amount: h7.monthlyFee, month: '2026-12', date: '2026-12-0' + a })
  }
  /* Дом №9 — оплатили кв. 1–5 (5 из 8) */
  for (const a of ['1', '2', '3', '4', '5']) {
    payments.push({ id: rid(), houseId: h9.id, apartment: a, amount: h9.monthlyFee, month: '2026-12', date: '2026-12-0' + a })
  }

  return {
    houses: [h7, h9],
    admin: { login: 'admin', password: 'admin123' },
    contractors: [
      { id: rid(), name: 'Слесарь А. Н.' },
      { id: rid(), name: 'Электрик В. П.' },
      { id: rid(), name: 'Подрядчик «Чистый двор»' },
      { id: rid(), name: 'Подрядчик «ЭкоМусор»' }
    ],
    residents,
    payments,
    tickets: [
      {
        id: rid(), houseId: h7.id, apartment: '2', type: 'planned', category: 'Сантехника',
        description: 'Протекает кран на кухне, вода капает постоянно.', status: 'Завершено',
        executor: 'Слесарь А. Н.', createdAt: '2026-12-03T10:20:00', completedAt: '2026-12-04T12:00:00', messages: []
      },
      {
        id: rid(), houseId: h7.id, apartment: '4', type: 'planned', category: 'Электрика',
        description: 'Перегорела лампочка в подъезде на 3 этаже.', status: 'В работе',
        executor: 'Электрик В. П.', createdAt: '2026-12-05T09:10:00', completedAt: '', messages: []
      },
      {
        id: rid(), houseId: h9.id, apartment: '3', type: 'emergency', category: 'Аварийная ситуация',
        description: 'Прорыв трубы в подвале, вода поднимается. Нужна срочная помощь!', status: 'Отправлено',
        executor: '', createdAt: '2026-12-07T21:40:00', completedAt: '', messages: []
      }
    ],
    works: [
      { id: rid(), houseId: h7.id, title: 'Уборка территории', date: '2026-12-15', status: 'planned', cost: 440000, description: 'Ежемесячная уборка придомовой территории.', items: [] },
      { id: rid(), houseId: h7.id, title: 'Вывоз мусора', date: '2026-12-20', status: 'planned', cost: 550000, description: 'Плановый вывоз ТКО.', items: [] },
      { id: rid(), houseId: h9.id, title: 'Ремонт подъезда', date: '2026-12-18', status: 'planned', cost: 1200000, description: 'Косметический ремонт первого подъезда.', items: [
        { name: 'Краска', qty: 20, price: 30000 }, { name: 'Работы маляра', qty: 1, price: 600000 }
      ] }
    ],
    announcements: [
      { id: rid(), houseId: null, title: 'Добро пожаловать в «Ясный Дом»!', text: 'Теперь вы видите, куда идут деньги вашего дома: каждая сумма прозрачна.', date: '2026-12-01', type: 'info' },
      { id: rid(), houseId: h7.id, title: 'Плановое отключение воды', text: '15 декабря с 10:00 до 14:00 отключат холодную воду.', date: '2026-12-06', type: 'warn' },
      { id: rid(), houseId: h9.id, title: 'Собрание жильцов', text: '20 декабря в 19:00 во дворе состоится общее собрание.', date: '2026-12-05', type: 'info' }
    ],
    services: [...servicesFor(h7.id), ...servicesFor(h9.id)],
    notifications: [],
    _seededAt: today()
  }
}

export function loadDB() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? JSON.parse(raw) : seedDB()
  } catch {
    return seedDB()
  }
}

export function saveDB(db) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(db)) } catch { /* ignore */ }
}

/* Дом по идентификатору (или первый дом) */
export function getHouse(db, houseId) {
  return db.houses.find(h => h.id === houseId) || db.houses[0] || null
}

/* Казна = стартовое наполнение + взносы дома − стоимость выполненных работ (копейки) */
export function treasury(db, houseId) {
  const income = START_TREASURY + db.payments
    .filter(p => p.houseId === houseId)
    .reduce((s, p) => s + p.amount, 0)
  const spent = (db.works || [])
    .filter(w => w.houseId === houseId && w.status === 'done')
    .reduce((s, w) => s + (w.cost || 0), 0)
  return income - spent
}

export function isPaid(db, houseId, apartment, month) {
  const m = month || new Date().toISOString().slice(0, 7)
  return db.payments.some(p => p.houseId === houseId && p.apartment === apartment && p.month === m)
}

/* Объявления, видимые дому: свои + «во все дома» (houseId === null) */
export function announcementsForHouse(db, houseId) {
  return db.announcements.filter(a => a.houseId === houseId || a.houseId === null)
}

export function servicesForHouse(db, houseId) {
  return db.services.filter(s => s.houseId === houseId)
}

export function worksForHouse(db, houseId) {
  return db.works.filter(w => w.houseId === houseId)
}
