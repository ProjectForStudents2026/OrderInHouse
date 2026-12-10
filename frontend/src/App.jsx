import { Center, Loader } from '@mantine/core'
import { useApp } from './context/AppContext.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import RegisterDone from './pages/RegisterDone.jsx'
import Resident from './pages/Resident.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import Admin from './pages/Admin.jsx'

export default function App() {
  const { view, user, isAdmin, authReady } = useApp()

  /* Пока восстанавливается сессия — не мигаем главной страницей */
  if (!authReady) {
    return <Center mih="100vh"><Loader /></Center>
  }

  /* Авторизованного пользователя с главной сразу отправляем в его кабинет */
  if (view === 'landing') {
    if (isAdmin) return <Admin />
    if (user) return <Resident />
    return <Landing />
  }

  /* Защита экранов кабинетов */
  if (view === 'resident') return user ? <Resident /> : <Login />
  if (view === 'admin') return isAdmin ? <Admin /> : <AdminLogin />

  switch (view) {
    case 'login': return <Login />
    case 'register': return <Register />
    case 'registerDone': return <RegisterDone />
    case 'adminLogin': return <AdminLogin />
    default: return <Landing />
  }
}
