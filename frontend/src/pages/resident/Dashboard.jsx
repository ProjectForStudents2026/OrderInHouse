import { Stack, Card, Group, Text, Title, Button, SimpleGrid, Badge, Alert, ThemeIcon } from '@mantine/core'
import { IconAlertTriangle, IconCheck, IconTool } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { money, curMonth, monthName } from '../../lib/utils.js'
import { treasury, isPaid, getHouse, announcementsForHouse } from '../../lib/db.js'
import Stat from '../../components/Stat.jsx'

/* Главная жильца (A5) */
export default function Dashboard({ onGoRequests, onGoNews }) {
  const { db, user } = useApp()

  const house = getHouse(db, user.houseId)
  const paid = isPaid(db, user.houseId, user.apartment)
  const due = paid ? 0 : (house?.monthlyFee || 0)
  const kazna = treasury(db, user.houseId)
  const m = curMonth()
  const news = announcementsForHouse(db, user.houseId)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Здравствуйте, {user.fio}</Title>
        <Text size="sm" c="dimmed">Квартира {user.apartment} · {house?.address}</Text>
      </Stack>

      {user.status === 'pending' && (
        <Alert color="yellow" variant="light" icon={<IconAlertTriangle size={18} />}>
          Ваша регистрация ещё не подтверждена управляющей компанией.
        </Alert>
      )}

      <Button
        color="red"
        size="md"
        fullWidth
        leftSection={<IconTool size={20} />}
        onClick={onGoRequests}
        styles={{ label: { whiteSpace: 'normal', textAlign: 'center' } }}
      >
        Создать заявку: вызвать мастера
      </Button>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <Stat
          label={`К оплате за ${monthName(m)}`}
          value={money(due)}
          color={due ? 'blue' : 'teal'}
          hint={paid ? 'Взнос оплачен' : 'Взнос не оплачен'}
        />
        <Stat label="Казна дома" value={money(kazna)} color="teal" hint="Общая сумма по всем квартирам" />
      </SimpleGrid>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700}>Ваша оплата · {monthName(m)}</Text>
        <Text size="sm" c="dimmed" mb="md">
          Видна только ваша квартира. Оплаты других квартир не раскрываются
        </Text>
        <Group
          gap="xs"
          wrap="nowrap"
          p="xs"
          style={{
            border: '1px solid var(--mantine-color-gray-2)',
            borderRadius: 10,
            background: 'var(--mantine-color-teal-0)'
          }}
        >
          <ThemeIcon size={22} radius="xl" variant="light" color={paid ? 'teal' : 'gray'}>
            {paid ? <IconCheck size={14} /> : <IconAlertTriangle size={14} />}
          </ThemeIcon>
          <Text size="sm" fw={700}>Кв. {user.apartment}</Text>
        </Group>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Group justify="space-between" mb="md">
          <Text fw={700}>Объявления</Text>
          <Button size="compact-sm" variant="subtle" onClick={onGoNews}>Все новости</Button>
        </Group>
        {news.length === 0 ? (
          <Text c="dimmed" size="sm">Пока нет объявлений</Text>
        ) : (
          <Stack gap="sm">
            {news.map(a => (
              <Card key={a.id} withBorder radius="md" padding="md">
                <Group justify="space-between" wrap="nowrap">
                  <Text fw={600}>{a.title}</Text>
                  {a.houseId === null && <Badge color="gray" variant="light">Для всех домов</Badge>}
                </Group>
                <Text size="sm" mt={4}>{a.text}</Text>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
