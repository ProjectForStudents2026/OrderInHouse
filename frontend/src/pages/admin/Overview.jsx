import { SimpleGrid, Stack, Text, Title, Group, Loader, Alert, ThemeIcon, Button, Card, Menu } from '@mantine/core'
import {
  IconAlertTriangle, IconWallet, IconUsers, IconClipboardList,
  IconBuildingSkyscraper, IconCash, IconTools, IconSpeakerphone,
  IconDownload, IconFileSpreadsheet, IconFileTypePdf
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, treasuryState } from '../../lib/utils.js'
import { useApi } from '../../lib/useApi.js'
import Stat from '../../components/Stat.jsx'

export default function Overview({ onChange }) {
  const { activeHouseId, activeHouse } = useApp()
  const q = activeHouseId ? `?house_id=${activeHouseId}` : ''

  const { data: summary, loading: loadingS, error: errorS } = useApi(`/finance/summary${q}`, !!activeHouseId)
  const { data: residents, loading: loadingR } = useApi(`/admin/residents${q}`, !!activeHouseId)
  const { data: requests, loading: loadingQ } = useApi(`/admin/requests${q}`, !!activeHouseId)

  const residentsList = residents || []
  const requestsList = requests || []
  const loading = loadingS || loadingR || loadingQ

  const approved = residentsList.filter(r => r.status === 'approved').length
  const pending = residentsList.filter(r => r.status === 'pending').length
  const openRequests = requestsList.filter(r => r.status !== 'done').length
  const emergency = requestsList.filter(r => r.request_type === 'emergency' && r.status !== 'done').length
  const treasuryInfo = treasuryState(summary?.treasury)

  return (
    <Stack gap="lg">
      <Group gap="sm" wrap="nowrap" align="center">
        <ThemeIcon size={44} radius="md" variant="light" color="teal">
          <IconBuildingSkyscraper size={24} />
        </ThemeIcon>
        <Stack gap={0}>
          <Title order={2}>Обзор</Title>
          <Text size="sm" c="dimmed">
            {activeHouse?.address || 'Дом не выбран'} · показатели под управлением компании
          </Text>
        </Stack>
      </Group>

      {!loading && !errorS && treasuryInfo.isDeficit && (
        <Alert
          color="red"
          variant="light"
          radius="lg"
          icon={<IconAlertTriangle size={18} />}
          title="Казна дома в минусе"
        >
          <Group justify="space-between" wrap="wrap" gap="sm" align="center">
            <Text size="sm">
              Дефицит бюджета составляет {rub(Math.abs(treasuryInfo.value))}. Списание новых работ заблокировано до пополнения казны.
            </Text>
            {onChange && (
              <Button size="xs" color="red" variant="light" onClick={() => onChange('payments')}>
                Пополнить через платежи
              </Button>
            )}
          </Group>
        </Alert>
      )}

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : errorS ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{errorS}</Alert>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Stat
            label="Казна дома"
            value={rub(treasuryInfo.value)}
            color={treasuryInfo.color}
            badge={treasuryInfo.badge}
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
      )}

      {onChange && activeHouseId && (
        <Card withBorder radius="lg" padding="lg">
          <Text fw={600} mb="sm">Быстрые действия</Text>
          <Group gap="sm">
            <Button variant="light" color="teal" leftSection={<IconUsers size={16} />} onClick={() => onChange('residents')}>
              Жильцы
            </Button>
            <Button variant="light" color="blue" leftSection={<IconTools size={16} />} onClick={() => onChange('requests')}>
              Заявки
            </Button>
            <Button variant="light" color="indigo" leftSection={<IconCash size={16} />} onClick={() => onChange('payments')}>
              Платежи
            </Button>
            <Button variant="light" color="grape" leftSection={<IconSpeakerphone size={16} />} onClick={() => onChange('announcements')}>
              Объявление
            </Button>
            <Menu shadow="md" width={200} position="bottom-end">
              <Menu.Target>
                <Button variant="light" color="teal" leftSection={<IconDownload size={16} />}>
                  Экспорт финансов
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  component="a"
                  href={`/api/finance/export.csv?house_id=${activeHouseId}`}
                  leftSection={<IconFileSpreadsheet size={16} />}
                >
                  Таблица (Excel)
                </Menu.Item>
                <Menu.Item
                  component="a"
                  href={`/api/finance/export.pdf?house_id=${activeHouseId}`}
                  leftSection={<IconFileTypePdf size={16} />}
                >
                  PDF
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Card>
      )}
    </Stack>
  )
}
