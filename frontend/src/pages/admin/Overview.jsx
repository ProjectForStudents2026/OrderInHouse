import { SimpleGrid, Stack, Text, Title, Group, Loader, Alert, ThemeIcon, Button, Card, Menu } from '@mantine/core'
import {
  IconAlertTriangle, IconWallet, IconUsers, IconClipboardList,
  IconBuildingSkyscraper, IconDownload, IconFileSpreadsheet, IconFileTypePdf
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, treasuryState } from '../../lib/utils.js'
import { useApi } from '../../lib/useApi.js'
import Stat from '../../components/Stat.jsx'
import { DonutChartCard, BreakdownBarsCard, MonthlyBarChartCard } from '../../components/Charts.jsx'

const SHORT_MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']

function buildLast6Months(payments) {
  // Текущий месяц определяем по Москве (Europe/Moscow), а не по часовому поясу браузера
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Moscow', year: 'numeric', month: 'numeric',
  }).formatToParts(new Date())
  const get = t => +parts.find(p => p.type === t).value
  const curIndex = get('year') * 12 + (get('month') - 1)
  const buckets = []
  for (let i = 5; i >= 0; i -= 1) {
    const idx = curIndex - i
    const y = Math.floor(idx / 12)
    const m = idx % 12
    const key = `${y}-${String(m + 1).padStart(2, '0')}`
    buckets.push({ key, label: SHORT_MONTHS[m], value: 0 })
  }
  const map = Object.fromEntries(buckets.map(b => [b.key, b]))
  for (const p of payments || []) {
    const key = (p.paid_at || '').slice(0, 7)
    if (map[key]) map[key].value += Number(p.amount || 0)
  }
  return buckets
}

export default function Overview() {
  const { activeHouseId, activeHouse } = useApp()
  const q = activeHouseId ? `?house_id=${activeHouseId}` : ''
  const on = !!activeHouseId

  const { data: summary, loading: loadingS, error: errorS } = useApi(`/finance/summary${q}`, on)
  const { data: items } = useApi(`/finance/items${q}`, on)
  const { data: payments } = useApi(`/admin/payments${q}`, on)
  const { data: residents, loading: loadingR } = useApi(`/admin/residents${q}`, on)
  const { data: requests, loading: loadingQ } = useApi(`/admin/requests${q}`, on)

  const residentsList = residents || []
  const requestsList = requests || []
  const loading = loadingS || loadingR || loadingQ

  const approved = residentsList.filter(r => r.status === 'approved').length
  const pending = residentsList.filter(r => r.status === 'pending').length
  const openRequests = requestsList.filter(r => r.status !== 'done').length
  const emergency = requestsList.filter(r => r.request_type === 'emergency' && r.status !== 'done').length
  const treasuryInfo = treasuryState(summary?.treasury)

  const serviceItems = (items || []).map(it => ({
    label: it.name,
    value: Number(it.total ?? ((it.cost_price || 0) + (it.margin || 0))),
  }))
  const servicesTotal = serviceItems.reduce((s, it) => s + it.value, 0)

  const requestBreakdown = [
    { label: 'Отправлено', value: requestsList.filter(r => r.status === 'sent').length, color: 'blue' },
    { label: 'В работе', value: requestsList.filter(r => r.status === 'in_progress').length, color: 'yellow' },
    { label: 'Завершено', value: requestsList.filter(r => r.status === 'done').length, color: 'teal' },
  ]

  const monthlyBars = buildLast6Months(payments)

  return (
    <Stack gap="lg">
      <Card withBorder radius="md" padding="lg" className="hero-card">
        <Group justify="space-between" wrap="wrap" gap="md" align="center">
          <Group gap="md" wrap="nowrap" align="center" style={{ minWidth: 0 }}>
            <ThemeIcon size={48} radius="sm" variant="light" color="teal">
              <IconBuildingSkyscraper size={24} stroke={1.8} />
            </ThemeIcon>
            <Stack gap={2} style={{ minWidth: 0 }}>
              <div className="yd-eyebrow">СВОДКА ПО ДОМУ</div>
              <Title order={2} fz={{ base: 22, sm: 26 }} lh={1.15}>Обзор</Title>
              <Text size="sm" c="dimmed" truncate>
                {activeHouse?.address || 'Дом не выбран'}
              </Text>
            </Stack>
          </Group>

          {activeHouseId && (
            <Menu shadow="md" width={210} position="bottom-end">
              <Menu.Target>
                <Button
                  variant="light"
                  color="teal"
                  leftSection={<IconDownload size={16} />}
                >
                  Экспорт отчёта
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  component="a"
                  href={`/api/finance/export.pdf?house_id=${activeHouseId}`}
                  leftSection={<IconFileTypePdf size={16} />}
                >
                  Финансовый отчёт (PDF)
                </Menu.Item>
                <Menu.Item
                  component="a"
                  href={`/api/finance/export.csv?house_id=${activeHouseId}`}
                  leftSection={<IconFileSpreadsheet size={16} />}
                >
                  Таблица (Excel / CSV)
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </Group>
      </Card>

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : errorS ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{errorS}</Alert>
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Stat
              label="Баланс дома"
              value={rub(treasuryInfo.value)}
              color={treasuryInfo.color}
              icon={IconWallet}
              hint={treasuryInfo.hint}
            />
            <Stat
              label="Жильцов одобрено"
              value={approved}
              color="indigo"
              icon={IconUsers}
              hint={pending ? `на проверке: ${pending}` : 'нет новых заявок на регистрацию'}
            />
            <Stat
              label="Открытые заявки"
              value={openRequests}
              color="blue"
              icon={IconClipboardList}
              hint="заявки в статусе «Отправлено» или «В работе»"
            />
            <Stat
              label="Экстренные заявки"
              value={emergency}
              color="red"
              icon={IconAlertTriangle}
              hint="открытые аварийные заявки"
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <DonutChartCard
              eyebrow="ФИНАНСЫ"
              title="Структура расходов дома"
              items={serviceItems}
              centerValue={rub(servicesTotal)}
              centerLabel="в месяц"
              formatValue={rub}
            />
            <BreakdownBarsCard
              eyebrow="ОБРАЩЕНИЯ"
              title="Статусы заявок жильцов"
              items={requestBreakdown}
              emptyText="Заявок по дому пока нет"
            />
          </SimpleGrid>

          <MonthlyBarChartCard
            eyebrow="ДИНАМИКА ПОСТУПЛЕНИЙ"
            title="Платежи жильцов за последние 6 месяцев"
            subtitle={summary?.expected_monthly_income ? `План в месяц: ${rub(summary.expected_monthly_income)}` : undefined}
            data={monthlyBars}
            formatValue={rub}
          />
        </>
      )}
    </Stack>
  )
}
