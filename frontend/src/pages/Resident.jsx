import {
  IconHome, IconMessageChatbot,
  IconClipboardList, IconSpeakerphone, IconCreditCard
} from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import AppFrame from '../components/AppFrame.jsx'
import Dashboard from './resident/Dashboard.jsx'
import Bot from './resident/Bot.jsx'
import MyRequests from './resident/MyRequests.jsx'
import Payments from './resident/Payments.jsx'
import News from './resident/News.jsx'
import Profile from './resident/Profile.jsx'

const SECTIONS = [
  { value: 'dashboard', label: 'Главная', shortLabel: 'Главная', icon: IconHome },
  { value: 'bot', label: 'Чат-бот', shortLabel: 'Чат', icon: IconMessageChatbot },
  { value: 'requests', label: 'Мои заявки', shortLabel: 'Заявки', icon: IconClipboardList },
  { value: 'payments', label: 'Оплата услуг', shortLabel: 'Оплата', icon: IconCreditCard },
  { value: 'news', label: 'Объявления', shortLabel: 'Новости', icon: IconSpeakerphone }
]

export default function Resident() {
  const { user, route, navigate } = useApp()
  const go = (s) => navigate('resident/' + s)
  const known = SECTIONS.some(s => s.value === route.section) || route.section === 'profile'
  const section = route.name === 'resident' && known ? route.section : 'dashboard'

  if (!user) return null

  return (
    <AppFrame sections={SECTIONS} value={section} onChange={go}>
      {section === 'dashboard' && (
        <Dashboard
          onGoRequests={() => go('requests')}
          onGoNews={() => go('news')}
          onGoPayments={() => go('payments')}
        />
      )}
      {section === 'bot' && <Bot />}
      {section === 'requests' && <MyRequests />}
      {section === 'payments' && <Payments />}
      {section === 'news' && <News />}
      {section === 'profile' && <Profile />}
    </AppFrame>
  )
}
