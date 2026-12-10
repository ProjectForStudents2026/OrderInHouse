import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { IconCheck, IconAlertTriangle } from '@tabler/icons-react'
import { api } from '../lib/api.js'

const AppCtx = createContext(null)

const ADMIN_HOUSE_KEY = 'yd.adminHouseId'

function readHouseId() {
  try {
    const raw = localStorage.getItem(ADMIN_HOUSE_KEY)
    return raw ? Number(raw) : null
  } catch {
    return null
  }
}

export function AppProvider({ children }) {
  const [authUser, setAuthUser] = useState(null)     // пользователь из бэкенда (реальная сессия)
  const [authReady, setAuthReady] = useState(false)  // восстановлена ли сессия при загрузке
  const [view, setView] = useState('landing')        // текущий экран
  const [houses, setHouses] = useState([])           // дома в управлении (для панели УК)
  const [housesLoading, setHousesLoading] = useState(false)
  const [housesError, setHousesError] = useState('')
  const [switching, setSwitching] = useState(false)  // скелетон при смене дома УК
  const [activeHouseId, setActiveHouseId] = useState(readHouseId)

  /* Жилец и признак УК выводятся из текущей сессии бэкенда */
  const user = authUser && authUser.role === 'resident'
    ? {
        id: authUser.id,
        username: authUser.username,
        fio: authUser.fio,
        apartment: authUser.apartment_number,
        entrance: authUser.entrance,
        floor: authUser.floor,
        status: authUser.status,
        houseAddress: authUser.house_address
      }
    : null

  const isAdmin = authUser?.role === 'admin'

  /* Сохраняем выбранный УК дом, чтобы он не сбрасывался при перезагрузке */
  useEffect(() => {
    try { if (activeHouseId) localStorage.setItem(ADMIN_HOUSE_KEY, String(activeHouseId)) } catch { /* ignore */ }
  }, [activeHouseId])

  /* Смена дома УК показывает скелетон вместо данных прошлого дома */
  useEffect(() => {
    setSwitching(true)
    const t = setTimeout(() => setSwitching(false), 250)
    return () => clearTimeout(t)
  }, [activeHouseId])

  /* Восстановление сессии при загрузке страницы: спросим /me по куке */
  useEffect(() => {
    let alive = true
    api.get('/me')
      .then(me => { if (alive && me) setAuthUser(me) })
      .catch(() => { /* активной сессии нет */ })
      .finally(() => { if (alive) setAuthReady(true) })
    return () => { alive = false }
  }, [])

  /* Дома в управлении (только для УК) */
  const reloadHouses = useCallback(async () => {
    if (!isAdmin) { setHouses([]); setHousesError(''); return [] }
    setHousesLoading(true)
    setHousesError('')
    try {
      const list = await api.get('/houses')
      setHouses(list)
      return list
    } catch (err) {
      setHouses([])
      setHousesError(err.message)
      return []
    } finally {
      setHousesLoading(false)
    }
  }, [isAdmin])

  useEffect(() => { reloadHouses() }, [reloadHouses])

  /* Если выбранный дом недоступен — переключаемся на первый */
  useEffect(() => {
    if (houses.length === 0) return
    if (!houses.some(h => h.id === activeHouseId)) setActiveHouseId(houses[0].id)
  }, [houses, activeHouseId])

  const activeHouse = useMemo(
    () => houses.find(h => h.id === activeHouseId) || null,
    [houses, activeHouseId]
  )

  /* Вход: логин/пароль на бэкенде, затем профиль текущего пользователя */
  async function signIn(username, password) {
    await api.post('/auth/login', { username, password })
    const me = await api.get('/me')
    setAuthUser(me)
    return me
  }

  /* Выход: сброс куки на бэкенде + очистка локального состояния */
  async function signOut() {
    try { await api.post('/auth/logout') } catch { /* ignore */ }
    setAuthUser(null)
    setHouses([])
    setView('landing')
  }

  /* Перечитать профиль текущего пользователя (после правок в личном кабинете) */
  const refreshUser = useCallback(async () => {
    try {
      const me = await api.get('/me')
      setAuthUser(me)
      return me
    } catch {
      return null
    }
  }, [])

  function toast(message, type = 'ok', title) {
    notifications.show({
      title,
      message,
      color: type === 'err' ? 'red' : 'teal',
      icon: type === 'err' ? <IconAlertTriangle size={18} /> : <IconCheck size={18} />,
      autoClose: 3000
    })
  }

  const value = useMemo(() => ({
    user, isAdmin, authUser, authReady,
    houses, housesLoading, housesError,
    activeHouse, activeHouseId, setActiveHouseId, reloadHouses,
    switching,
    view, setView,
    signIn, signOut, refreshUser, toast
  }), [user, isAdmin, authUser, authReady, houses, housesLoading, housesError, activeHouse, activeHouseId, reloadHouses, switching, view])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
