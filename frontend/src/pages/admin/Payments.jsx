import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, Select, NumberInput,
  SimpleGrid, Table, Loader, Alert, Menu
} from '@mantine/core'
import {
  IconAlertTriangle, IconDownload, IconFileSpreadsheet, IconFileTypePdf
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, curMonth, monthName, today, formatDate, treasuryState } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import Stat from '../../components/Stat.jsx'
import { DonutChartCard } from '../../components/Charts.jsx'

export default function Payments() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const q = activeHouseId ? `?house_id=${activeHouseId}` : ''
  const on = !!activeHouseId

  const { data: payments, loading: loadingP, error: errorP, reload } = useApi(`/admin/payments${q}`, on)
  const { data: residents } = useApi(`/admin/residents${q}`, on)
  const { data: summary, reload: reloadSummary } = useApi(`/finance/summary${q}`, on)
  const treasuryInfo = treasuryState(summary?.treasury)

  const apartments = [...new Set((residents || []).map(r => r.apartment_number))]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

  const [apartment, setApartment] = useState('')
  const [amount, setAmount] = useState(summary?.monthly_fee || 5000)
  const [paidAt, setPaidAt] = useState(today())
  const [sending, setSending] = useState(false)

  const list = payments || []
  const m = curMonth()
  const total = list.reduce((s, p) => s + p.amount, 0)
  const paidCount = new Set(list.filter(p => (p.paid_at || '').slice(0, 7) === m).map(p => p.apartment_number)).size
  const history = [...list].sort((a, b) => (b.paid_at || '').localeCompare(a.paid_at || ''))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!apartment) { toast('Выберите квартиру', 'err'); return }
    if (!(Number(amount) > 0)) { toast('Введите сумму платежа', 'err'); return }
    setSending(true)
    try {
      await api.post('/admin/payments', {
        house_id: activeHouseId,
        apartment_number: apartment,
        amount: Number(amount),
        paid_at: paidAt
      })
      toast('Платёж внесён')
      reload()
      reloadSummary()
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSending(false)
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Платежи</Title>
        <Text size="sm" c="dimmed">{activeHouse?.address} · внесение взносов и история поступлений</Text>
      </Stack>

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Stat
          label="Баланс дома"
          value={rub(treasuryInfo.value)}
          color={treasuryInfo.color}
          hint={treasuryInfo.hint}
        />
        <Stat label="Всего внесено" value={rub(total)} color="blue" />
        <Stat label={`Оплатили за ${monthName(m)}`} value={`${paidCount} / ${summary?.apartments_count || 0}`} hint="квартир" />
      </SimpleGrid>

      {(summary?.apartments_count || 0) > 0 && (
        <DonutChartCard
          eyebrow={`СБОР ВЗНОСОВ · ${monthName(m).toUpperCase()}`}
          title="Оплата взносов по квартирам"
          items={[
            { label: 'Оплатили взнос', value: paidCount, color: '#0d9488' },
            { label: 'Ожидается оплата', value: Math.max(0, (summary?.apartments_count || 0) - paidCount), color: '#64748b' },
          ]}
          centerValue={`${Math.round((paidCount / Math.max(1, summary?.apartments_count || 1)) * 100)}%`}
          centerLabel="собрано"
          formatValue={v => `${v} кв.`}
        />
      )}

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb={4}>Внесение платежа</Text>
        <Text size="sm" c="dimmed" mb="md">Сумма по умолчанию равна взносу дома</Text>
        <form onSubmit={handleSubmit}>
          <SimpleGrid cols={{ base: 1, xs: 2, sm: 4 }} spacing="md" verticalSpacing="md">
            <Select
              label="Квартира"
              data={apartments.map(a => ({ value: a, label: 'Кв. ' + a }))}
              value={apartment}
              onChange={v => setApartment(v || '')}
              placeholder="Выберите квартиру"
              allowDeselect={false}
              searchable
              aria-label="Квартира"
            />
            <NumberInput
              label="Сумма, ₽"
              value={amount}
              onChange={setAmount}
              min={1}
              aria-label="Сумма платежа"
            />
            <div>
              <Text size="sm" fw={500} mb={6}>Дата</Text>
              <input
                type="date"
                value={paidAt}
                onChange={e => setPaidAt(e.target.value)}
                aria-label="Дата платежа"
                style={{
                  width: '100%', height: 36, padding: '0 10px', borderRadius: 4,
                  border: '1px solid var(--mantine-color-default-border)',
                  background: 'var(--mantine-color-body)', color: 'inherit'
                }}
              />
            </div>
            <Button type="submit" loading={sending} style={{ alignSelf: 'flex-end' }}>Внести платёж</Button>
          </SimpleGrid>
        </form>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Group justify="space-between" mb="md">
          <Text fw={700}>История платежей</Text>
          <Menu shadow="md" width={200} position="bottom-end">
            <Menu.Target>
              <Button variant="light" size="xs" leftSection={<IconDownload size={16} />}>
                Экспорт
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                component="a"
                href={`/api/admin/payments/export?house_id=${activeHouseId}`}
                leftSection={<IconFileSpreadsheet size={16} />}
              >
                Таблица (Excel)
              </Menu.Item>
              <Menu.Item
                component="a"
                href={`/api/admin/payments/export.pdf?house_id=${activeHouseId}`}
                leftSection={<IconFileTypePdf size={16} />}
              >
                PDF
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
        {loadingP ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : errorP ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{errorP}</Alert>
        ) : history.length === 0 ? (
          <Text c="dimmed" ta="center" py="md">Платежей пока нет</Text>
        ) : (
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Дата</Table.Th>
                <Table.Th>Квартира</Table.Th>
                <Table.Th ta="right">Сумма</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {history.map(p => (
                <Table.Tr key={p.id}>
                  <Table.Td>{formatDate(p.paid_at)}</Table.Td>
                  <Table.Td>Кв. {p.apartment_number}</Table.Td>
                  <Table.Td ta="right" fw={600}>{rub(p.amount)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </Stack>
  )
}
