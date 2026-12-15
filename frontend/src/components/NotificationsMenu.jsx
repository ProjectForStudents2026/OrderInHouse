import { useCallback, useEffect, useState } from 'react'
import {
  ActionIcon, Indicator, Popover, Modal, Stack, Group, Text, Button,
  ScrollArea, ThemeIcon, Loader, Center, UnstyledButton, Tooltip, Box
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import {
  IconBell, IconInfoCircle, IconTool, IconCash, IconSpeakerphone,
  IconChecks, IconBellOff, IconCalendarStats
} from '@tabler/icons-react'
import { api } from '../lib/api.js'
import { timeAgo } from '../lib/utils.js'

const TYPE_META = {
  info: { color: 'blue', icon: IconInfoCircle },
  request: { color: 'orange', icon: IconTool },
  payment: { color: 'teal', icon: IconCash },
  announcement: { color: 'grape', icon: IconSpeakerphone },
  work: { color: 'indigo', icon: IconCalendarStats }
}

export default function NotificationsMenu() {
  const isMobile = useMediaQuery('(max-width: 48em)', false, { getInitialValueInEffect: false })
  const [opened, setOpened] = useState(false)
  const [count, setCount] = useState(0)
  const [items, setItems] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadCount = useCallback(() => {
    api.get('/notifications/unread-count')
      .then(r => setCount(r?.count || 0))
      .catch(() => {  })
  }, [])

  useEffect(() => {
    loadCount()
    const timer = setInterval(loadCount, 15000)
    return () => clearInterval(timer)
  }, [loadCount])

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const list = await api.get('/notifications?limit=30')
      setItems(list)
      if (list.some(n => !n.is_read)) {
        try { await api.post('/notifications/read-all') } catch {  }
        setItems(list.map(n => ({ ...n, is_read: true })))
        loadCount()
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [loadCount])

  function toggle() {
    const next = !opened
    setOpened(next)
    if (next) loadList()
  }

  async function markAll() {
    try { await api.post('/notifications/read-all') } catch {  }
    setItems(prev => (prev || []).map(n => ({ ...n, is_read: true })))
    loadCount()
  }

  async function markOne(id) {
    try { await api.post(`/notifications/${id}/read`) } catch {  }
    setItems(prev => (prev || []).map(n => (n.id === id ? { ...n, is_read: true } : n)))
    loadCount()
  }

  const markAllButton = count > 0 ? (
    <Button size="compact-xs" variant="subtle" leftSection={<IconChecks size={14} />} onClick={markAll}>
      Прочитать все
    </Button>
  ) : null

  const listBody = loading ? (
    <Center py="xl"><Loader size="sm" /></Center>
  ) : !items || items.length === 0 ? (
    <Center py="xl">
      <Stack align="center" gap="xs">
        <ThemeIcon size={40} radius="xl" variant="light" color="gray"><IconBellOff size={20} /></ThemeIcon>
        <Text size="sm" c="dimmed">Уведомлений пока нет</Text>
      </Stack>
    </Center>
  ) : (
    <ScrollArea.Autosize mah={420} type={isMobile ? 'auto' : 'hover'}>
      <Stack gap={0}>
        {items.map(n => {
          const meta = TYPE_META[n.type] || TYPE_META.info
          const Icon = meta.icon
          return (
            <UnstyledButton
              key={n.id}
              className="yd-notif-item"
              onClick={() => { if (!n.is_read) markOne(n.id) }}
              style={{
                padding: '12px 16px',
                borderTop: '1px solid var(--mantine-color-default-border)',
                background: n.is_read ? 'transparent' : 'var(--mantine-color-teal-light)',
                textAlign: 'left'
              }}
            >
              <Group gap="sm" wrap="nowrap" align="flex-start">
                <ThemeIcon size={32} radius="md" variant="light" color={meta.color}>
                  <Icon size={16} />
                </ThemeIcon>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Group justify="space-between" wrap="nowrap" gap="xs">
                    <Text size="sm" fw={n.is_read ? 500 : 700} truncate>{n.title}</Text>
                    {!n.is_read && <Box w={8} h={8} style={{ borderRadius: 8, background: 'var(--mantine-color-teal-6)', flexShrink: 0 }} />}
                  </Group>
                  {n.body && <Text size="xs" c="dimmed" mt={2}>{n.body}</Text>}
                  <Text size="xs" c="dimmed" mt={4}>{timeAgo(n.created_at)}</Text>
                </div>
              </Group>
            </UnstyledButton>
          )
        })}
      </Stack>
    </ScrollArea.Autosize>
  )

  const bell = (
    <Tooltip label="Уведомления" disabled={opened || isMobile}>
      <Indicator disabled={count === 0} label={count > 99 ? '99+' : count} size={16} color="red" offset={4}>
        <ActionIcon variant="subtle" size="lg" onClick={toggle} aria-label="Уведомления">
          <IconBell size={20} />
        </ActionIcon>
      </Indicator>
    </Tooltip>
  )

  if (isMobile) {
    return (
      <>
        {bell}
        <Modal
          opened={opened}
          onClose={() => setOpened(false)}
          title="Уведомления"
          centered
          radius="lg"
          size="sm"
          padding={0}
          withinPortal
        >
          <Stack gap={0}>
            {markAllButton && (
              <Group justify="flex-end" px="md" pb="xs">{markAllButton}</Group>
            )}
            {listBody}
          </Stack>
        </Modal>
      </>
    )
  }

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-end"
      offset={8}
      width={360}
      shadow="md"
      radius="lg"
      withinPortal
    >
      <Popover.Target>
        <Box>{bell}</Box>
      </Popover.Target>

      <Popover.Dropdown p={0}>
        <Group justify="space-between" p="md" pb="xs">
          <Text fw={700}>Уведомления</Text>
          {markAllButton}
        </Group>
        {listBody}
      </Popover.Dropdown>
    </Popover>
  )
}
