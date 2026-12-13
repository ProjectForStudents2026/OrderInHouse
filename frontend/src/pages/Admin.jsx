import { Stack, Skeleton } from '@mantine/core'
import {
  IconLayoutGrid, IconUsers, IconCash, IconTools,
  IconCalendarStats, IconSpeakerphone, IconBuildingSkyscraper, IconUsersGroup,
  IconMessage2
} from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import AppFrame from '../components/AppFrame.jsx'
import Overview from './admin/Overview.jsx'
import Residents from './admin/Residents.jsx'
import Payments from './admin/Payments.jsx'
import Requests from './admin/Requests.jsx'
import Chats from './admin/Chats.jsx'
import Executors from './admin/Executors.jsx'
import Planning from './admin/Planning.jsx'
import Announcements from './admin/Announcements.jsx'
import Houses from './admin/Houses.jsx'
import Profile from './resident/Profile.jsx'

const SECTIONS = [
  { value: 'overview', label: 'Обзор', shortLabel: 'Обзор', icon: IconLayoutGrid },
  { value: 'residents', label: 'Жильцы', shortLabel: 'Жильцы', icon: IconUsers },
  { value: 'executors', label: 'Исполнители', shortLabel: 'Люди', icon: IconUsersGroup },
  { value: 'payments', label: 'Платежи', shortLabel: 'Платежи', icon: IconCash },
  { value: 'requests', label: 'Заявки', shortLabel: 'Заявки', icon: IconTools },
  { value: 'chats', label: 'Чат', shortLabel: 'Чат', icon: IconMessage2 },
  { value: 'planning', label: 'Работы', shortLabel: 'Работы', icon: IconCalendarStats },
  { value: 'announcements', label: 'Объявления', shortLabel: 'Новости', icon: IconSpeakerphone },
  { value: 'houses', label: 'Дома', shortLabel: 'Дома', icon: IconBuildingSkyscraper }
]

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
  const { activeHouseId, switching, route, navigate } = useApp()
  const go = (s) => navigate('admin/' + s)
  const known = SECTIONS.some(s => s.value === route.section) || route.section === 'profile'
  const section = route.name === 'admin' && known ? route.section : 'overview'

  function renderSection() {
    switch (section) {
      case 'overview':
        return <Overview onChange={go} />
      case 'residents':
        return <SwitchSkeleton switching={switching}><Residents key={activeHouseId} /></SwitchSkeleton>
      case 'executors':
        return <SwitchSkeleton switching={switching}><Executors key={activeHouseId} /></SwitchSkeleton>
      case 'payments':
        return <SwitchSkeleton switching={switching}><Payments key={activeHouseId} /></SwitchSkeleton>
      case 'requests':
        return <SwitchSkeleton switching={switching}><Requests key={activeHouseId} /></SwitchSkeleton>
      case 'chats':
        return <SwitchSkeleton switching={switching}><Chats key={activeHouseId} /></SwitchSkeleton>
      case 'planning':
        return <SwitchSkeleton switching={switching}><Planning key={activeHouseId} /></SwitchSkeleton>
      case 'announcements':
        return <SwitchSkeleton switching={switching}><Announcements key={activeHouseId} /></SwitchSkeleton>
      case 'houses':
        return <Houses onAdded={() => go('overview')} />
      case 'profile':
        return <Profile />
      default:
        return null
    }
  }

  return (
    <AppFrame sections={SECTIONS} value={section} onChange={go}>
      {renderSection()}
    </AppFrame>
  )
}
