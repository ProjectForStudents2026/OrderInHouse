import { Card, Group, Badge, Text, Divider } from '@mantine/core'
import { formatDate, requestStatusColor, requestStatusLabel } from '../lib/utils.js'

/* Карточка заявки (данные бэкенда). У открытой экстренной — красная рамка */
export default function TicketCard({ ticket, addressLabel, children }) {
  const emergency = ticket.request_type === 'emergency' && ticket.status !== 'done'

  return (
    <Card
      withBorder
      radius="md"
      padding="md"
      style={emergency ? { borderColor: 'var(--mantine-color-red-5)', borderWidth: 2 } : undefined}
    >
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs">
          <Badge variant="light" color={ticket.request_type === 'emergency' ? 'red' : 'gray'}>
            {ticket.request_type === 'emergency' ? 'Экстренная' : 'Плановая'}
          </Badge>
          <Badge variant="light" color="teal">{ticket.category}</Badge>
        </Group>
        <Badge color={requestStatusColor(ticket.status)}>{requestStatusLabel(ticket.status)}</Badge>
      </Group>

      <Text mt="sm">{ticket.description}</Text>

      <Text size="xs" c="dimmed" mt="xs">
        {addressLabel ? addressLabel + ' · ' : ''}
        Кв. {ticket.apartment_number} · {formatDate(ticket.created_at)}
        {ticket.executor ? ' · Исполнитель: ' + ticket.executor : ''}
      </Text>

      {children && <><Divider my="sm" />{children}</>}
    </Card>
  )
}
