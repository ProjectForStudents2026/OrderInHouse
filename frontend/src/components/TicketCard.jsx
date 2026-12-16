import { Card, Group, Badge, Text, Divider } from '@mantine/core'
import { IconAlertTriangle, IconClock, IconHome, IconUserCheck } from '@tabler/icons-react'
import { formatDate, requestStatusColor, requestStatusLabel } from '../lib/utils.js'

export default function TicketCard({ ticket, addressLabel, children }) {
  const emergency = ticket.request_type === 'emergency' && ticket.status !== 'done'

  return (
    <Card
      withBorder
      radius="lg"
      padding="md"
      className={emergency ? 'yd-card-lift' : undefined}
      style={
        emergency
          ? {
              '--card-accent': 'var(--mantine-color-red-5)',
              borderColor: 'color-mix(in srgb, var(--mantine-color-red-5) 45%, var(--yd-border))',
            }
          : undefined
      }
    >
      <Group justify="space-between" wrap="wrap" gap="xs" style={{ position: 'relative', zIndex: 1 }}>
        <Group gap="xs">
          <Badge
            variant="light"
            color={ticket.request_type === 'emergency' ? 'red' : 'gray'}
            leftSection={ticket.request_type === 'emergency' ? <IconAlertTriangle size={12} /> : null}
          >
            {ticket.request_type === 'emergency' ? 'Экстренная' : 'Плановая'}
          </Badge>
          <Badge variant="light" color="teal">{ticket.category}</Badge>
        </Group>
        <Badge variant="light" color={requestStatusColor(ticket.status)}>
          {requestStatusLabel(ticket.status)}
        </Badge>
      </Group>

      <Text mt="sm" fw={500} lh={1.5} style={{ position: 'relative', zIndex: 1 }}>
        {ticket.description}
      </Text>

      <Group gap="md" mt="sm" wrap="wrap" style={{ position: 'relative', zIndex: 1 }}>
        <Group gap={5} wrap="nowrap">
          <IconHome size={13} style={{ opacity: 0.55 }} />
          <Text size="xs" c="dimmed">
            {addressLabel ? `${addressLabel} · ` : ''}Кв. {ticket.apartment_number}
          </Text>
        </Group>
        <Group gap={5} wrap="nowrap">
          <IconClock size={13} style={{ opacity: 0.55 }} />
          <Text size="xs" c="dimmed">{formatDate(ticket.created_at)}</Text>
        </Group>
        {ticket.executor && (
          <Group gap={5} wrap="nowrap">
            <IconUserCheck size={13} style={{ opacity: 0.55 }} />
            <Text size="xs" c="dimmed">{ticket.executor}</Text>
          </Group>
        )}
      </Group>

      {children && (
        <>
          <Divider my="sm" />
          <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
        </>
      )}
    </Card>
  )
}
