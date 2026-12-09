import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, SegmentedControl, Select,
  Textarea
} from '@mantine/core'
import { IconSend } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rid, nowISO, TICKET_CATEGORIES } from '../../lib/utils.js'
import TicketCard from '../../components/TicketCard.jsx'

/* Мои заявки (A5, Функция 6, UC-5) */
export default function MyRequests() {
  const { db, update, user, toast } = useApp()
  const [type, setType] = useState('emergency')
  const [category, setCategory] = useState('Сантехника')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const list = db.tickets
    .filter(t => t.houseId === user.houseId && t.apartment === user.apartment)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  function handleSubmit(e) {
    e.preventDefault()
    if (!description.trim()) { setError('Опишите проблему'); return }
    setError('')
    update(d => {
      d.tickets.push({
        id: rid(),
        houseId: user.houseId,
        apartment: user.apartment,
        type,
        category,
        description: description.trim(),
        status: 'Отправлено',
        executor: '',
        createdAt: nowISO(),
        completedAt: '',
        messages: []
      })
    })
    setDescription('')
    toast(type === 'emergency'
      ? 'Заявка отправлена, вам перезвонят в течение 5 минут'
      : 'Заявка отправлена')
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Мои заявки</Title>
        <Text size="sm" c="dimmed">Экстренная (аварийная) или плановая (бытовая) заявка</Text>
      </Stack>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">Создать заявку</Text>
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <div>
              <Text size="sm" fw={500} mb={6}>Тип заявки</Text>
              <SegmentedControl
                fullWidth
                value={type}
                onChange={setType}
                data={[
                  { label: '🚨 Экстренная', value: 'emergency' },
                  { label: '📋 Плановая', value: 'planned' }
                ]}
              />
            </div>

            <Select
              label="Категория"
              data={TICKET_CATEGORIES}
              value={category}
              onChange={v => setCategory(v || 'Прочее')}
              allowDeselect={false}
            />

            <div>
              <Textarea
                label="Описание проблемы"
                placeholder="Опишите проблему подробно…"
                value={description}
                onChange={e => setDescription(e.currentTarget.value)}
                maxLength={1000}
                minRows={3}
                autosize
                error={error || undefined}
              />
              <Text size="xs" c="dimmed" ta="right" mt={4}>{description.length}/1000</Text>
            </div>

            <Button type="submit" leftSection={<IconSend size={16} />} style={{ alignSelf: 'flex-start' }}>
              Отправить заявку
            </Button>
          </Stack>
        </form>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Group justify="space-between" mb="md">
          <Text fw={700}>История заявок</Text>
          <Text size="sm" c="dimmed">Всего: {list.length}</Text>
        </Group>
        {list.length === 0 ? (
          <Text size="sm" c="dimmed">У вас пока нет заявок</Text>
        ) : (
          <Stack gap="sm">
            {list.map(t => <TicketCard key={t.id} ticket={t} />)}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
