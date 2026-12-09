import { Card, Group, Badge, Text, Divider } from '@mantine/core'
import { formatDate, ticketColor, ticketTypeLabel } from '../lib/utils.js'

/* Карточка заявки. У открытой экстренной — красная рамка */
export default function TicketCard({ ticket, addressLabel, children }) {
  const emergency = ticket.type === 'emergency' && ticket.status !== 'Завершено' && ticket.status !== 'Отклонено'

  return (
    <Card
      withBorder
      radius="md"
      padding="md"
      style={emergency ? { borderColor: 'var(--mantine-color-red-5)', borderWidth: 2 } : undefined}
    >
      <Group justify="space-between" wrap="nowrap">
        <Group gap="xs">
          <Badge variant="light" color={ticket.type === 'emergency' ? 'red' : 'gray'}>
            {ticketTypeLabel(ticket.type)}
          </Badge>
          <Badge variant="light" color="teal">{ticket.category}</Badge>
        </Group>
        <Badge color={ticketColor(ticket.status)}>{ticket.status}</Badge>
      </Group>

      <Text mt="sm">{ticket.description}</Text>

      <Text size="xs" c="dimmed" mt="xs">
        {addressLabel ? addressLabel + ' · ' : ''}
        Кв. {ticket.apartment} · {formatDate(ticket.createdAt)}
        {ticket.executor ? ' · Исполнитель: ' + ticket.executor : ''}
      </Text>

      {children && <><Divider my="sm" />{children}</>}
    </Card>
  )
}
