import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { IconCheck, IconAlertTriangle } from '@tabler/icons-react'
import { loadDB, saveDB, seedDB, getHouse } from '../lib/db.js'

const AppCtx = createContext(null)

const ADMIN_HOUSE_KEY = 'yd.adminHouseId'
const RESIDENT_HOUSE_KEY = 'yd.residentHouseId'

function readMemory(key) {
  try { return localStorage.getItem(key) } catch { return null }
}

export function AppProvider({ children }) {
  const [db, setDb] = useState(loadDB)
  const [user, setUser] = useState(null)          // авторизованный жилец
  const [isAdmin, setIsAdmin] = useState(false)   // авторизован ли УК
  const [view, setView] = useState('landing')     // текущий экран
  const [switching, setSwitching] = useState(false) // скелетон при смене дома УК
  const [activeHouseId, setActiveHouseId] = useState(() => {
    const saved = readMemory(ADMIN_HOUSE_KEY)
    const initial = loadDB()
    return initial.houses.some(h => h.id === saved) ? saved : (initial.houses[0]?.id || null)
  })

  /* Сохраняем выбранный УК дом, чтобы он не сбрасывался при перезагрузке */
  useEffect(() => {
    try { if (activeHouseId) localStorage.setItem(ADMIN_HOUSE_KEY, activeHouseId) } catch { /* ignore */ }
  }, [activeHouseId])

  /* Смена дома УК показывает скелетон вместо данных прошлого дома (A3/A7) */
  useEffect(() => {
    setSwitching(true)
    const t = setTimeout(() => setSwitching(false), 250)
    return () => clearTimeout(t)
  }, [activeHouseId])

  useEffect(() => { saveDB(db) }, [db])

  function toast(message, type = 'ok') {
    notifications.show({
      message,
      color: type === 'err' ? 'red' : 'teal',
      icon: type === 'err' ? <IconAlertTriangle size={18} /> : <IconCheck size={18} />,
      autoClose: 3000
    })
  }

  function update(mutator) {
    setDb(prev => {
      const next = JSON.parse(JSON.stringify(prev))
      mutator(next)
      return next
    })
  }

  function logout() {
    setUser(null)
    setIsAdmin(false)
    setView('landing')
  }

  function reset() {
    const fresh = seedDB()
    setDb(fresh)
    setActiveHouseId(fresh.houses[0]?.id || null)
    setUser(null)
    setIsAdmin(false)
    setView('landing')
    toast('Демо-данные восстановлены')
  }

  const house = useMemo(() => getHouse(db, activeHouseId), [db, activeHouseId])

  const value = useMemo(() => ({
    db, update, reset,
    user, setUser,
    isAdmin, setIsAdmin,
    view, setView,
    toast,
    logout,
    activeHouseId, setActiveHouseId, house, switching,
    RESIDENT_HOUSE_KEY, readMemory
  }), [db, user, isAdmin, view, activeHouseId, house, switching])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
