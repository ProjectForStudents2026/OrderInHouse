import { useState } from 'react'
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
  { value: 'dashboard', label: 'Главная', icon: IconHome },
  { value: 'bot', label: 'ИИ-бот', icon: IconMessageChatbot },
  { value: 'requests', label: 'Мои заявки', icon: IconClipboardList },
  { value: 'payments', label: 'Оплата услуг', icon: IconCreditCard },
  { value: 'news', label: 'Объявления', icon: IconSpeakerphone }
]

export default function Resident() {
  const { user } = useApp()
  const [section, setSection] = useState('dashboard')

  if (!user) return null

  return (
    <AppFrame sections={SECTIONS} value={section} onChange={setSection}>
      {section === 'dashboard' && (
        <Dashboard
          onGoRequests={() => setSection('requests')}
          onGoNews={() => setSection('news')}
          onGoPayments={() => setSection('payments')}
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
