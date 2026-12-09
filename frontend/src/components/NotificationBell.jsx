import { useState } from 'react'
import { Indicator, ActionIcon, Popover, Stack, Text, ScrollArea, Group } from '@mantine/core'
import { IconBell, IconBellOff } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { formatDate, plural } from '../lib/utils.js'

/* Колокольчик: счётчик, 20 последних, при открытии помечает прочитанным */
export default function NotificationBell() {
  const { db, user, update } = useApp()
  const [opened, setOpened] = useState(false)

  if (!user) return null

  const list = db.notifications
    .filter(n => n.residentId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20)
  const unread = list.filter(n => !n.read).length

  function handleChange(o) {
    setOpened(o)
    if (o && unread > 0) {
      update(d => { d.notifications.forEach(n => { if (n.residentId === user.id) n.read = true }) })
    }
  }

  return (
    <Popover opened={opened} onChange={handleChange} width={320} position="bottom-end" shadow="md" radius="md">
      <Popover.Target>
        <Indicator disabled={unread === 0} label={unread} size={16} color="red" offset={4}>
          <ActionIcon variant="subtle" size="lg" aria-label="Уведомления" onClick={() => handleChange(!opened)}>
            <IconBell size={20} />
          </ActionIcon>
        </Indicator>
      </Popover.Target>
      <Popover.Dropdown p={0}>
        <Group justify="space-between" p="sm" style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
          <Text fw={600} size="sm">Уведомления</Text>
          <Text size="xs" c="dimmed">
            {unread > 0 ? `${unread} ${plural(unread, ['новое', 'новых', 'новых'])}` : 'всё прочитано'}
          </Text>
        </Group>
        <ScrollArea.Autosize mah={320}>
          {list.length === 0 ? (
            <Stack align="center" gap={4} p="lg">
              <IconBellOff size={26} color="var(--mantine-color-gray-5)" />
              <Text size="sm" c="dimmed">Пока нет уведомлений</Text>
            </Stack>
          ) : list.map(n => (
            <div key={n.id} style={{ padding: '10px 12px', borderBottom: '1px solid var(--mantine-color-gray-1)' }}>
              <Text size="sm">{n.text}</Text>
              <Text size="xs" c="dimmed" mt={2}>{formatDate(n.date)}</Text>
            </div>
          ))}
        </ScrollArea.Autosize>
      </Popover.Dropdown>
    </Popover>
  )
}
