import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, SegmentedControl, Select,
  Textarea, Loader, Alert
} from '@mantine/core'
import { IconSend, IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../lib/api.js'
import { REQUEST_CATEGORIES } from '../../lib/utils.js'
import { useApi } from '../../lib/useApi.js'
import TicketCard from '../../components/TicketCard.jsx'

/* Мои заявки жильца (данные бэкенда) */
export default function MyRequests() {
  const { toast } = useApp()
  const { data, loading, error, reload } = useApi('/requests/my')

  const [type, setType] = useState('emergency')
  const [category, setCategory] = useState(REQUEST_CATEGORIES[0])
  const [description, setDescription] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [sending, setSending] = useState(false)

  const list = data || []

  async function handleSubmit(e) {
    e.preventDefault()
    if (!description.trim()) { setFieldError('Опишите проблему'); return }
    setFieldError('')
    setSending(true)
    try {
      await api.post('/requests', { category, request_type: type, description: description.trim() })
      setDescription('')
      toast(type === 'emergency'
        ? 'Заявка отправлена, вам перезвонят в течение 5 минут'
        : 'Заявка отправлена')
      reload()
    } catch (err) {
      setFieldError(err.message)
    } finally {
      setSending(false)
    }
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
              data={REQUEST_CATEGORIES}
              value={category}
              onChange={v => setCategory(v || REQUEST_CATEGORIES[0])}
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
                error={fieldError || undefined}
              />
              <Text size="xs" c="dimmed" ta="right" mt={4}>{description.length}/1000</Text>
            </div>

            <Button type="submit" loading={sending} leftSection={<IconSend size={16} />} style={{ alignSelf: 'flex-start' }}>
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

        {loading ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : error ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
        ) : list.length === 0 ? (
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
