import { useState } from 'react'
import { Stack, Skeleton } from '@mantine/core'
import {
  IconLayoutGrid, IconUsers, IconCash, IconTools,
  IconCalendarStats, IconSpeakerphone, IconBuildingSkyscraper
} from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import AppFrame from '../components/AppFrame.jsx'
import Overview from './admin/Overview.jsx'
import Residents from './admin/Residents.jsx'
import Payments from './admin/Payments.jsx'
import Requests from './admin/Requests.jsx'
import Planning from './admin/Planning.jsx'
import Announcements from './admin/Announcements.jsx'
import Houses from './admin/Houses.jsx'

const SECTIONS = [
  { value: 'overview', label: 'Обзор', icon: IconLayoutGrid },
  { value: 'residents', label: 'Жильцы', icon: IconUsers },
  { value: 'payments', label: 'Платежи', icon: IconCash },
  { value: 'requests', label: 'Заявки', icon: IconTools },
  { value: 'planning', label: 'Работы', icon: IconCalendarStats },
  { value: 'announcements', label: 'Объявления', icon: IconSpeakerphone },
  { value: 'houses', label: 'Дома', icon: IconBuildingSkyscraper }
]

/* Пока идёт смена дома — показываем скелетон, а не данные прошлого дома (A3/A7) */
function SwitchSkeleton({ switching, children }) {
  if (!switching) return children
  return (
    <Stack gap="md">
      <Skeleton height={90} radius="md" />
      <Skeleton height={260} radius="md" />
    </Stack>
  )
}

export default function Admin() {
  const { activeHouseId, setActiveHouseId, switching } = useApp()
  const [section, setSection] = useState('overview')

  function renderSection() {
    switch (section) {
      case 'overview':
        return <Overview onOpenHouse={id => { setActiveHouseId(id); setSection('payments') }} />
      case 'residents':
        return <SwitchSkeleton switching={switching}><Residents key={activeHouseId} /></SwitchSkeleton>
      case 'payments':
        return <SwitchSkeleton switching={switching}><Payments key={activeHouseId} /></SwitchSkeleton>
      case 'requests':
        return <SwitchSkeleton switching={switching}><Requests key={activeHouseId} /></SwitchSkeleton>
      case 'planning':
        return <SwitchSkeleton switching={switching}><Planning key={activeHouseId} /></SwitchSkeleton>
      case 'announcements':
        return <SwitchSkeleton switching={switching}><Announcements key={activeHouseId} /></SwitchSkeleton>
      case 'houses':
        return <Houses onAdded={() => setSection('overview')} />
      default:
        return null
    }
  }

  return (
    <AppFrame sections={SECTIONS} value={section} onChange={setSection}>
      {renderSection()}
    </AppFrame>
  )
}
