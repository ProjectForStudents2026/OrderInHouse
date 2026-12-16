import { Center, Loader } from '@mantine/core'
import { useApp } from './context/AppContext.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import RegisterDone from './pages/RegisterDone.jsx'
import Resident from './pages/Resident.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import Admin from './pages/Admin.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'

export default function App() {
  const { view, user, isAdmin, authReady } = useApp()

  if (!authReady) {
    return <Center mih="100vh"><Loader /></Center>
  }

  if (view === 'landing') {
    if (isAdmin) return <Admin />
    if (user) return <Resident />
    return <Landing />
  }

  if (view === 'resident') return user ? <Resident /> : <Login />
  if (view === 'admin') return isAdmin ? <Admin /> : <AdminLogin />

  switch (view) {
    case 'login': return <Login />
    case 'register': return <Register />
    case 'registerDone': return <RegisterDone />
    case 'adminLogin': return <AdminLogin />
    case 'forgotPassword': return <ForgotPassword />
    default: return <Landing />
  }
}
