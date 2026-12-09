import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, SimpleGrid, Modal, Table,
  Accordion, Badge, Alert
} from '@mantine/core'
import { IconPrinter, IconAlertTriangle } from '@tabler/icons-react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RTooltip, Legend } from 'recharts'
import { useApp } from '../../context/AppContext.jsx'
import { money, curMonth, monthName } from '../../lib/utils.js'
import { getHouse, servicesForHouse, worksForHouse } from '../../lib/db.js'
import Stat from '../../components/Stat.jsx'
import EstimateTable from '../../components/EstimateTable.jsx'

/* Палитра диаграммы расходов (A1) */
const PIE_COLORS = ['#0ca678', '#1098ad', '#4263eb', '#7048e8', '#e8590c', '#f08c00', '#495057']

/* Финансы дома (A5) */
export default function Finance() {
  const { db, user, toast } = useApp()

  const house = getHouse(db, user.houseId)
  const services = servicesForHouse(db, user.houseId)
  const works = worksForHouse(db, user.houseId).sort((a, b) => a.date.localeCompare(b.date))

  const [detail, setDetail] = useState(null)

  const income = (house?.apartments || 0) * (house?.monthlyFee || 0)
  const totalExp = services.reduce((s, e) => s + e.cost + e.margin, 0)
  const ukMargin = Math.round(income * (house?.ukMarginPercent || 0) / 100)
  const reserve = income - totalExp - ukMargin

  const pieData = services.map(e => ({ name: e.name, value: e.cost + e.margin }))

  function downloadPDF() {
    toast('Открываю диалог печати — выберите «Сохранить как PDF»')
    setTimeout(() => window.print(), 400)
  }

  return (
    <>
      {/* Заголовок печатного отчёта — виден только при печати */}
      <div className="print-only" style={{ marginBottom: 16 }}>
        <Title order={2}>Отчёт о расходах дома {house?.address} за {monthName(curMonth())}</Title>
      </div>

      <Stack gap="lg">
        <Group justify="space-between" wrap="nowrap" className="no-print">
          <Stack gap={2}>
            <Title order={2}>Финансы дома</Title>
            <Text size="sm" c="dimmed">{house?.address} · {monthName(curMonth())}</Text>
          </Stack>
          <Button variant="light" leftSection={<IconPrinter size={16} />} onClick={downloadPDF}>
            Скачать отчёт PDF
          </Button>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <Stat label="Доходы (взносы)" value={money(income)} color="blue" hint={`${house?.apartments || 0} кв. × ${money(house?.monthlyFee || 0)}`} />
          <Stat label="Расходы на услуги" value={money(totalExp)} hint="себестоимость + маржа подрядчиков" />
          <Stat label="Резерв дома" value={money(reserve)} color="teal" hint="нераспределённый остаток" />
        </SimpleGrid>

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          <Card withBorder radius="md" padding="lg">
            <Text fw={700} mb="md">Структура расходов</Text>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={false}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <RTooltip formatter={(v) => money(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card withBorder radius="md" padding="lg">
            <Text fw={700} mb="md">Статьи расходов</Text>
            <Stack gap="xs">
              {services.map((e, i) => (
                <Group key={e.id} justify="space-between" wrap="nowrap">
                  <Group gap="xs">
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <Text size="sm">{e.name}</Text>
                  </Group>
                  <Button size="compact-sm" variant="subtle" onClick={() => setDetail(e)}>
                    {money(e.cost + e.margin)}
                  </Button>
                </Group>
              ))}
              <Group justify="space-between" pt="xs" style={{ borderTop: '1px solid var(--mantine-color-gray-2)' }}>
                <Text size="sm" fw={700}>Маржа УК</Text>
                <Text size="sm" fw={700}>{money(ukMargin)}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Фиксированная ставка</Text>
                <Badge variant="light">{house?.ukMarginPercent}%</Badge>
              </Group>
            </Stack>
          </Card>
        </SimpleGrid>

        <Card withBorder radius="md" padding="lg">
          <Text fw={700} mb="md">Плановые работы и сметы</Text>
          {works.length === 0 ? (
            <Text c="dimmed" size="sm">Плановых работ нет</Text>
          ) : (
            <Accordion variant="separated">
              {works.map(w => (
                <Accordion.Item key={w.id} value={w.id}>
                  <Accordion.Control>
                    <Group justify="space-between" wrap="nowrap" pr="md">
                      <Text size="sm" fw={600}>{w.title}</Text>
                      <Group gap="xs">
                        <Badge color={w.status === 'done' ? 'teal' : 'blue'} variant="light">
                          {w.status === 'done' ? 'Выполнена' : 'Запланирована'}
                        </Badge>
                        <Text size="sm">{money(w.cost)}</Text>
                      </Group>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    {w.description && <Text size="sm" c="dimmed" mb="sm">{w.description}</Text>}
                    {w.items && w.items.length > 0 ? (
                      <Table.ScrollContainer minWidth={420}>
                        <EstimateTable items={w.items} />
                      </Table.ScrollContainer>
                    ) : (
                      <Text size="sm" c="dimmed">Смета не детализирована. Стоимость работы: {money(w.cost)}</Text>
                    )}
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          )}
        </Card>

        <Alert color="gray" variant="light" className="no-print" icon={<IconAlertTriangle size={18} />}>
          Итоговая стоимость услуг = себестоимость подрядчика + фиксированная маржа.
          Маржа УК зафиксирована на уровне {house?.ukMarginPercent}% и не зависит от объёма работ.
        </Alert>
      </Stack>

      {/* Окно услуги: себестоимость, маржа, подрядчик */}
      <Modal opened={detail !== null} onClose={() => setDetail(null)} title={detail ? `Услуга: ${detail.name}` : ''} centered>
        {detail && (
          <Table>
            <Table.Tbody>
              <Table.Tr><Table.Td c="dimmed">Подрядчик</Table.Td><Table.Td>{detail.contractor || '—'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td c="dimmed">Себестоимость</Table.Td><Table.Td>{money(detail.cost)}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td c="dimmed">Маржа подрядчика</Table.Td><Table.Td>{money(detail.margin)}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td c="dimmed">Итого</Table.Td><Table.Td fw={700}>{money(detail.cost + detail.margin)}</Table.Td></Table.Tr>
              <Table.Tr>
                <Table.Td c="dimmed">Доля маржи в цене</Table.Td>
                <Table.Td>{Math.round(detail.margin / (detail.cost + detail.margin) * 100)}%</Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        )}
      </Modal>
    </>
  )
}
