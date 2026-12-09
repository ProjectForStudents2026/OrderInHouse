import { useState } from 'react'
import {
  IconHome, IconChartPie, IconMessageChatbot,
  IconClipboardList, IconSpeakerphone
} from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import AppFrame from '../components/AppFrame.jsx'
import Dashboard from './resident/Dashboard.jsx'
import Finance from './resident/Finance.jsx'
import Bot from './resident/Bot.jsx'
import MyRequests from './resident/MyRequests.jsx'
import News from './resident/News.jsx'

const SECTIONS = [
  { value: 'dashboard', label: 'Главная', icon: IconHome },
  { value: 'finance', label: 'Финансы', icon: IconChartPie },
  { value: 'bot', label: 'ИИ-бот', icon: IconMessageChatbot },
  { value: 'requests', label: 'Мои заявки', icon: IconClipboardList },
  { value: 'news', label: 'Объявления', icon: IconSpeakerphone }
]

export default function Resident() {
  const { user } = useApp()
  const [section, setSection] = useState('dashboard')

  if (!user) return null

  return (
    <AppFrame sections={SECTIONS} value={section} onChange={setSection}>
      {section === 'dashboard' && <Dashboard onGoRequests={() => setSection('requests')} onGoNews={() => setSection('news')} />}
      {section === 'finance' && <Finance />}
      {section === 'bot' && <Bot />}
      {section === 'requests' && <MyRequests />}
      {section === 'news' && <News />}
    </AppFrame>
  )
}
