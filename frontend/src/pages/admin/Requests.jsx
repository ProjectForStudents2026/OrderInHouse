import { useState } from 'react'
import { Stack, Card, Group, Text, Title, Select, Button, SegmentedControl } from '@mantine/core'
import { useApp } from '../../context/AppContext.jsx'
import { getHouse } from '../../lib/db.js'
import { TICKET_STATUSES } from '../../lib/utils.js'
import TicketCard from '../../components/TicketCard.jsx'

/* Обработка заявок жильцов (A6) */
export default function Requests() {
  const { db, update, toast } = useApp()

  const [status, setStatus] = useState('all')
  const [houseFilter, setHouseFilter] = useState('all')

  const fioFor = (houseId, apartment) => {
    const r = db.residents.find(x => x.houseId === houseId && x.apartment === apartment)
    return r ? r.fio : '—'
  }

  const emergencyOpen = t => t.type === 'emergency' && t.status !== 'Завершено' && t.status !== 'Отклонено'

  const rows = db.tickets
    .filter(t => houseFilter === 'all' || t.houseId === houseFilter)
    .filter(t => status === 'all' || t.status === status)
    .sort((a, b) => {
      const ea = emergencyOpen(a) ? 0 : 1
      const eb = emergencyOpen(b) ? 0 : 1
      if (ea !== eb) return ea - eb
      return b.createdAt.localeCompare(a.createdAt)
    })

  function setTicketStatus(id, next) {
    update(d => {
      const t = d.tickets.find(x => x.id === id)
      if (!t) return
      t.status = next
      t.completedAt = next === 'Завершено' ? new Date().toISOString().slice(0, 16) : ''
    })
    toast('Статус заявки обновлён')
  }

  function assignExecutor(id, executor) {
    update(d => {
      const t = d.tickets.find(x => x.id === id)
      if (!t) return
      t.executor = executor
      if (t.status === 'Отправлено') t.status = 'В работе'
    })
    toast('Исполнитель назначен')
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Заявки жильцов</Title>
        <Text size="sm" c="dimmed">Открытые экстренные — первыми</Text>
      </Stack>

      <Group gap="md" wrap="wrap">
        <SegmentedControl
          value={status}
          onChange={setStatus}
          data={[
            { value: 'all', label: 'Все' },
            ...TICKET_STATUSES.map(s => ({ value: s, label: s }))
          ]}
        />
        <Select
          label="Дом"
          data={[{ value: 'all', label: 'Все дома' }, ...db.houses.map(h => ({ value: h.id, label: h.address }))]}
          value={houseFilter}
          onChange={v => v && setHouseFilter(v)}
          allowDeselect={false}
          w={220}
          aria-label="Фильтр по дому"
        />
      </Group>

      {rows.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Text c="dimmed" ta="center">Заявок пока нет</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          {rows.map(t => {
            const house = getHouse(db, t.houseId)
            return (
              <TicketCard
                key={t.id}
                ticket={t}
                addressLabel={`${house?.address} · ${fioFor(t.houseId, t.apartment)}`}
              >
                <Group justify="space-between" wrap="wrap" gap="sm">
                  <Select
                    label="Исполнитель"
                    data={db.contractors.map(c => ({ value: c.name, label: c.name }))}
                    value={t.executor || null}
                    onChange={v => v && assignExecutor(t.id, v)}
                    placeholder="Не назначен"
                    clearable={false}
                    searchable
                    w={240}
                    aria-label="Исполнитель"
                  />
                  <Group gap="xs">
                    {t.status === 'Отправлено' && (
                      <Button size="sm" onClick={() => setTicketStatus(t.id, 'В работе')}>Взять в работу</Button>
                    )}
                    {t.status === 'В работе' && (
                      <Button size="sm" color="teal" onClick={() => setTicketStatus(t.id, 'Завершено')}>Завершить</Button>
                    )}
                  </Group>
                </Group>
              </TicketCard>
            )
          })}
        </Stack>
      )}
    </Stack>
  )
}
