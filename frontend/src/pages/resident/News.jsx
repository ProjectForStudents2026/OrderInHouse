import { Stack, Card, Group, Text, Title, Badge, ThemeIcon } from '@mantine/core'
import { IconInfoCircle, IconAlertTriangle, IconTool } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { money, formatDate } from '../../lib/utils.js'
import { announcementsForHouse, worksForHouse, getHouse } from '../../lib/db.js'

/* Объявления и события дома (A6) */
export default function News() {
  const { db, user } = useApp()

  const house = getHouse(db, user.houseId)
  const announcements = announcementsForHouse(db, user.houseId)
    .sort((a, b) => b.date.localeCompare(a.date))
  const works = worksForHouse(db, user.houseId)
    .sort((a, b) => a.date.localeCompare(b.date))

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Объявления и события</Title>
        <Text size="sm" c="dimmed">{house?.address} · уведомления от управляющей компании</Text>
      </Stack>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">Лента объявлений</Text>
        {announcements.length === 0 ? (
          <Text size="sm" c="dimmed">Пока нет объявлений</Text>
        ) : (
          <Stack gap="sm">
            {announcements.map(a => {
              const warn = a.type === 'warn'
              return (
                <Card
                  key={a.id}
                  withBorder
                  radius="md"
                  padding="md"
                  style={warn ? {
                    borderColor: 'var(--mantine-color-yellow-5)',
                    background: 'var(--mantine-color-yellow-0)'
                  } : undefined}
                >
                  <Group justify="space-between" wrap="nowrap" mb={4}>
                    <Group gap="xs" wrap="nowrap">
                      <ThemeIcon size={24} radius="xl" variant="light" color={warn ? 'yellow' : 'teal'}>
                        {warn ? <IconAlertTriangle size={14} /> : <IconInfoCircle size={14} />}
                      </ThemeIcon>
                      <Text fw={600}>{a.title}</Text>
                    </Group>
                    <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>{formatDate(a.date)}</Text>
                  </Group>
                  <Text size="sm" pl={32}>{a.text}</Text>
                  {a.houseId === null && (
                    <Badge color="gray" variant="light" mt="sm" ml={32}>Для всех домов</Badge>
                  )}
                </Card>
              )
            })}
          </Stack>
        )}
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Group gap="xs" mb="md">
          <IconTool size={18} />
          <Text fw={700}>Планируемые работы</Text>
        </Group>
        {works.length === 0 ? (
          <Text size="sm" c="dimmed">Нет запланированных работ</Text>
        ) : (
          <Stack gap="sm">
            {works.map(w => (
              <Card key={w.id} withBorder radius="md" padding="md">
                <Group justify="space-between" wrap="nowrap">
                  <Text fw={600}>{w.title}</Text>
                  <Group gap="xs" wrap="nowrap">
                    <Badge color={w.status === 'done' ? 'teal' : 'blue'} variant="light">
                      {w.status === 'done' ? 'Выполнена' : 'Запланирована'}
                    </Badge>
                    <Text size="sm" fw={600}>{money(w.cost)}</Text>
                  </Group>
                </Group>
                <Text size="xs" c="dimmed" mt={2}>{formatDate(w.date)}</Text>
                {w.description && <Text size="sm" mt={4}>{w.description}</Text>}
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
