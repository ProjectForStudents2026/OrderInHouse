import { useState } from 'react'
import { Stack, Card, Group, Text, Title, Select, Button, SegmentedControl, Loader, Alert } from '@mantine/core'
import { IconAlertTriangle, IconUserCheck } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import TicketCard from '../../components/TicketCard.jsx'

const STATUS_OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'sent', label: 'Отправлено' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'done', label: 'Завершено' }
]

/* Обработка заявок жильцов дома — данные бэкенда */
export default function Requests() {
  const { toast, activeHouseId } = useApp()
  const { data, loading, error, reload } = useApi(
    `/admin/requests?house_id=${activeHouseId}`,
    !!activeHouseId
  )
  const { data: executors } = useApi(
    `/admin/executors?house_id=${activeHouseId}`,
    !!activeHouseId
  )

  const [status, setStatus] = useState('all')

  const activeExecutors = (executors || []).filter(e => e.status === 'active')
  const executorOptions = activeExecutors.map(e => ({
    value: e.fio,
    label: e.specialization && e.specialization !== 'Прочее'
      ? `${e.fio} · ${e.specialization}`
      : e.fio
  }))

  const emergencyOpen = t => t.request_type === 'emergency' && t.status !== 'done'

  const rows = (data || [])
    .filter(t => status === 'all' || t.status === status)
    .sort((a, b) => {
      const ea = emergencyOpen(a) ? 0 : 1
      const eb = emergencyOpen(b) ? 0 : 1
      if (ea !== eb) return ea - eb
      return (b.created_at || '').localeCompare(a.created_at || '')
    })

  async function patch(id, body, message) {
    try {
      await api.patch(`/admin/requests/${id}`, body)
      toast(message)
      reload()
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Заявки жильцов</Title>
        <Text size="sm" c="dimmed">Открытые экстренные — первыми</Text>
      </Stack>

      <SegmentedControl value={status} onChange={setStatus} data={STATUS_OPTIONS} />

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : error ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
      ) : rows.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Text c="dimmed" ta="center">Заявок пока нет</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          {rows.map(t => (
            <TicketCard key={t.id} ticket={t} addressLabel={t.fio}>
              <Group justify="space-between" wrap="wrap" gap="sm" align="flex-end">
                <ExecutorField
                  value={t.executor}
                  options={executorOptions}
                  onSave={v => patch(t.id, { executor: v }, 'Исполнитель назначен')}
                />
                <Group gap="xs">
                  {t.status === 'sent' && (
                    <Button size="sm" onClick={() => patch(t.id, { status: 'in_progress' }, 'Заявка взята в работу')}>
                      Взять в работу
                    </Button>
                  )}
                  {t.status === 'in_progress' && (
                    <Button size="sm" color="teal" onClick={() => patch(t.id, { status: 'done' }, 'Заявка завершена')}>
                      Завершить
                    </Button>
                  )}
                </Group>
              </Group>
            </TicketCard>
          ))}
        </Stack>
      )}
    </Stack>
  )
}

/* Назначение исполнителя из справочника: выбор сохраняется сразу */
function ExecutorField({ value, options, onSave }) {
  const data = value && !options.some(o => o.value === value)
    ? [{ value, label: `${value} (вне справочника)` }, ...options]
    : options

  return (
    <Select
      label="Исполнитель"
      placeholder="Не назначен"
      data={data}
      value={value || null}
      onChange={v => { if (v && v !== (value || '')) onSave(v) }}
      searchable
      clearable
      nothingFoundMessage="Нет исполнителей — добавьте во вкладке «Исполнители»"
      leftSection={<IconUserCheck size={16} />}
      w={280}
      aria-label="Исполнитель"
    />
  )
}
