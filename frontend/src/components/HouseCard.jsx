import { Card, Group, Text, Badge, Stack, ThemeIcon } from '@mantine/core'
import { IconBuildingSkyscraper } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { money, curMonth } from '../lib/utils.js'
import { treasury } from '../lib/db.js'

/* Карточка дома для экрана «Обзор» */
export default function HouseCard({ house, onOpen }) {
  const { db } = useApp()

  const kazna = treasury(db, house.id)
  const approved = db.residents.filter(r => r.houseId === house.id && r.status === 'approved').length
  const pending = db.residents.filter(r => r.houseId === house.id && r.status === 'pending').length
  const tickets = db.tickets.filter(t => t.houseId === house.id)
  const fresh = tickets.filter(t => t.status === 'Отправлено').length
  const emergency = tickets.filter(t => t.type === 'emergency' && t.status !== 'Завершено' && t.status !== 'Отклонено').length
  const paid = new Set(
    db.payments.filter(p => p.houseId === house.id && p.month === curMonth()).map(p => p.apartment)
  ).size

  return (
    <Card withBorder radius="md" padding="lg" style={{ cursor: 'pointer' }} onClick={onOpen}>
      <Group gap="xs" mb="xs">
        <ThemeIcon variant="light" radius="md"><IconBuildingSkyscraper size={18} /></ThemeIcon>
        <Text fw={700}>{house.address}</Text>
      </Group>

      <Stack gap={6}>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">Казна дома</Text>
          <Text fw={600} c="teal">{money(kazna)}</Text>
        </Group>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">Оплатили за месяц</Text>
          <Text fw={600}>{paid} из {house.apartments}</Text>
        </Group>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">Жильцов одобрено</Text>
          <Text fw={600}>{approved}</Text>
        </Group>
      </Stack>

      <Group gap="xs" mt="md">
        {emergency > 0 && <Badge color="red">Экстренных: {emergency}</Badge>}
        {fresh > 0 && <Badge color="blue">Новых заявок: {fresh}</Badge>}
        {pending > 0 && <Badge color="yellow">На проверке: {pending}</Badge>}
        {emergency === 0 && fresh === 0 && pending === 0 && <Badge color="teal" variant="light">Всё в порядке</Badge>}
      </Group>
    </Card>
  )
}
