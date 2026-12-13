import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { IconCheck, IconAlertTriangle } from '@tabler/icons-react'
import { api } from '../lib/api.js'

const AppCtx = createContext(null)

const ADMIN_HOUSE_KEY = 'yd.adminHouseId'
const SNOW_KEY = 'yd.snow'

function readHouseId() {
  try {
    const raw = localStorage.getItem(ADMIN_HOUSE_KEY)
    return raw ? Number(raw) : null
  } catch {
    return null
  }
}

function readSnow() {
  try {
    const raw = localStorage.getItem(SNOW_KEY)
    return raw === null ? true : raw === 'true'
  } catch {
    return true
  }
}

const TOP_ROUTES = new Set([
  'landing', 'login', 'register', 'registerDone', 'adminLogin', 'resident', 'admin'
])

function parseRoute(raw) {
  const clean = String(raw || '').replace(/^#/, '').replace(/^\/+/, '')
  const [name, section] = clean.split('/')
  if (!TOP_ROUTES.has(name)) return { name: 'landing', section: null }
  return { name, section: section || null }
}

function routeToHash(route) {
  return route.section ? `${route.name}/${route.section}` : route.name
}

export function AppProvider({ children }) {
  const [authUser, setAuthUser] = useState(null)     
  const [authReady, setAuthReady] = useState(false)  
  const [route, setRoute] = useState(() => parseRoute(window.location.hash)) 
  const [houses, setHouses] = useState([])           
  const [housesLoading, setHousesLoading] = useState(false)
  const [housesError, setHousesError] = useState('')
  const [switching, setSwitching] = useState(false)  
  const [activeHouseId, setActiveHouseId] = useState(readHouseId)
  const [snow, setSnow] = useState(readSnow)         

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

  const view = route.name

  const routeRef = useRef(route)
  useEffect(() => { routeRef.current = route }, [route])

  const navigate = useCallback((to) => {
    const next = typeof to === 'string' ? parseRoute(to) : to
    const cur = routeRef.current
    if (cur.name === next.name && cur.section === next.section) return
    const hash = routeToHash(next)
    try { window.history.pushState({ yd: hash }, '', '#' + hash) } catch {  }
    routeRef.current = next
    setRoute(next)
  }, [])

  useEffect(() => {
    try {
      window.history.replaceState({ yd: routeToHash(routeRef.current) }, '', '#' + routeToHash(routeRef.current))
    } catch {  }

    function sync() {
      const raw = window.history.state?.yd || window.location.hash
      const next = parseRoute(raw)
      routeRef.current = next
      setRoute(next)
    }

    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => {
    try { if (activeHouseId) localStorage.setItem(ADMIN_HOUSE_KEY, String(activeHouseId)) } catch {  }
  }, [activeHouseId])

  useEffect(() => {
    try { localStorage.setItem(SNOW_KEY, String(snow)) } catch {  }
  }, [snow])

  useEffect(() => {
    setSwitching(true)
    const t = setTimeout(() => setSwitching(false), 250)
    return () => clearTimeout(t)
  }, [activeHouseId])

  useEffect(() => {
    let alive = true
    api.get('/me')
      .then(me => { if (alive && me) setAuthUser(me) })
      .catch(() => {  })
      .finally(() => { if (alive) setAuthReady(true) })
    return () => { alive = false }
  }, [])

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

  useEffect(() => {
    if (!isAdmin) return
    let alive = true
    const refresh = async () => {
      try {
        const list = await api.get('/houses')
        if (!alive) return
        setHouses(prev => (JSON.stringify(prev) === JSON.stringify(list) ? prev : list))
      } catch {  }
    }
    const timer = setInterval(refresh, 10000)
    return () => { alive = false; clearInterval(timer) }
  }, [isAdmin])

  useEffect(() => {
    if (houses.length === 0) return
    if (!houses.some(h => h.id === activeHouseId)) setActiveHouseId(houses[0].id)
  }, [houses, activeHouseId])

  const activeHouse = useMemo(
    () => houses.find(h => h.id === activeHouseId) || null,
    [houses, activeHouseId]
  )

  async function signIn(username, password, secretKey) {
    await api.post('/auth/login', { username, password, secret_key: secretKey })
    const me = await api.get('/me')
    setAuthUser(me)
    return me
  }

  async function signOut() {
    try { await api.post('/auth/logout') } catch {  }
    setAuthUser(null)
    setHouses([])
    navigate('landing')
  }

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
    view, route, setView: navigate, navigate,
    snow, setSnow,
    signIn, signOut, refreshUser, toast
  }), [user, isAdmin, authUser, authReady, houses, housesLoading, housesError, activeHouse, activeHouseId, reloadHouses, switching, view, route, navigate, snow])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
