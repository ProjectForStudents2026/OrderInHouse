import { Stack, Card, Group, Text, Title, Badge, ThemeIcon, Alert, Loader } from '@mantine/core'
import { IconInfoCircle, IconTool, IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { formatDate, rub, workStatusColor, workStatusLabel } from '../../lib/utils.js'
import { useApi } from '../../lib/useApi.js'

/* Объявления и события дома (данные бэкенда) */
export default function News() {
  const { user } = useApp()

  const { data: announcements, loading: loadingA, error: errorA } = useApi('/announcements')
  const { data: works, loading: loadingW, error: errorW } = useApi('/works')

  const listA = announcements || []
  const listW = works || []

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Объявления и события</Title>
        <Text size="sm" c="dimmed">{user.houseAddress} · уведомления от управляющей компании</Text>
      </Stack>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">Лента объявлений</Text>
        {loadingA ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : errorA ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{errorA}</Alert>
        ) : listA.length === 0 ? (
          <Text size="sm" c="dimmed">Пока нет объявлений</Text>
        ) : (
          <Stack gap="sm">
            {listA.map(a => (
              <Card key={a.id} withBorder radius="md" padding="md">
                <Group justify="space-between" wrap="nowrap" mb={4}>
                  <Group gap="xs" wrap="nowrap">
                    <ThemeIcon size={24} radius="xl" variant="light" color="teal">
                      <IconInfoCircle size={14} />
                    </ThemeIcon>
                    <Text fw={600}>{a.title}</Text>
                  </Group>
                  <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>{formatDate(a.created_at)}</Text>
                </Group>
                <Text size="sm" pl={32}>{a.body}</Text>
              </Card>
            ))}
          </Stack>
        )}
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Group gap="xs" mb="md">
          <IconTool size={18} />
          <Text fw={700}>Планируемые работы</Text>
        </Group>
        {loadingW ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : errorW ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{errorW}</Alert>
        ) : listW.length === 0 ? (
          <Text size="sm" c="dimmed">Нет запланированных работ</Text>
        ) : (
          <Stack gap="sm">
            {listW.map(w => (
              <Card key={w.id} withBorder radius="md" padding="md">
                <Group justify="space-between" wrap="nowrap">
                  <Text fw={600}>{w.title}</Text>
                  <Group gap="xs" wrap="nowrap">
                    <Badge color={workStatusColor(w.status)} variant="light">{workStatusLabel(w.status)}</Badge>
                    <Text size="sm" fw={600}>{rub(w.cost)}</Text>
                  </Group>
                </Group>
                <Text size="xs" c="dimmed" mt={2}>{formatDate(w.planned_date)}</Text>
                {w.description && <Text size="sm" mt={4}>{w.description}</Text>}
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
