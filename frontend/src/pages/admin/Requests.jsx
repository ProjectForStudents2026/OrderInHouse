import { useState } from 'react'
import { Stack, Card, Group, Text, Title, Select, Button, SegmentedControl, Loader, Alert, Menu } from '@mantine/core'
import { IconAlertTriangle, IconUserCheck, IconDownload, IconFileSpreadsheet, IconFileTypePdf } from '@tabler/icons-react'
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

  // Исполнителей подбираем только по категории заявки:
  // специализация исполнителя должна совпадать с категорией («Сантехника»/«Электрика»/«Прочее»).
  const executorOptions = category => activeExecutors
    .filter(e => e.specialization === category)
    .map(e => ({ value: e.fio, label: e.fio }))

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
      <Group justify="space-between" align="flex-start" wrap="wrap">
        <Stack gap={2}>
          <Title order={2}>Заявки жильцов</Title>
          <Text size="sm" c="dimmed">Открытые экстренные — первыми</Text>
        </Stack>
        <Menu shadow="md" width={200} position="bottom-end">
          <Menu.Target>
            <Button variant="light" size="xs" leftSection={<IconDownload size={16} />}>
              Экспорт
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              component="a"
              href={`/api/admin/requests/export?house_id=${activeHouseId}`}
              leftSection={<IconFileSpreadsheet size={16} />}
            >
              Таблица (Excel)
            </Menu.Item>
            <Menu.Item
              component="a"
              href={`/api/admin/requests/export.pdf?house_id=${activeHouseId}`}
              leftSection={<IconFileTypePdf size={16} />}
            >
              PDF
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>

      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <SegmentedControl value={status} onChange={setStatus} data={STATUS_OPTIONS} />
      </div>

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
                  options={executorOptions(t.category)}
                  category={t.category}
                  disabled={t.status === 'done'}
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

function ExecutorField({ value, options, category, onSave, disabled = false }) {
  const data = value && !options.some(o => o.value === value)
    ? [{ value, label: `${value} (вне справочника)` }, ...options]
    : options

  return (
    <Select
      label="Исполнитель"
      placeholder={disabled ? 'Заявка завершена' : 'Не назначен'}
      data={data}
      value={value || null}
      onChange={v => { if (v && v !== (value || '')) onSave(v) }}
      searchable
      clearable={!disabled}
      disabled={disabled}
      nothingFoundMessage={`Нет исполнителей категории «${category}» — добавьте во вкладке «Исполнители»`}
      leftSection={<IconUserCheck size={16} />}
      w={{ base: '100%', xs: 280 }}
      aria-label="Исполнитель"
    />
  )
}
