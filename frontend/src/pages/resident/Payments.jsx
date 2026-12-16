import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, Badge, Table, ThemeIcon,
  SimpleGrid, Loader, Alert, Modal, Divider, ScrollArea
} from '@mantine/core'
import {
  IconWallet, IconReceipt2, IconCircleCheck, IconAlertTriangle,
  IconCreditCard, IconListDetails, IconDownload
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, formatDate, monthName, curMonth, treasuryState } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import Stat from '../../components/Stat.jsx'

export default function Payments() {
  const { toast, user } = useApp()
  const { data: finance, loading: loadingF, error: errorF, reload: reloadF } = useApi('/me/finance')
  const { data: services, loading: loadingS } = useApi('/me/services')
  const { data: payments, loading: loadingP, reload: reloadP } = useApi('/me/payments')

  const [confirmOpened, setConfirmOpened] = useState(false)
  const [paying, setPaying] = useState(false)

  const due = finance?.amount_due || 0
  const monthlyFee = finance?.monthly_fee || 0
  const treasuryInfo = treasuryState(finance?.treasury, 'общие средства дома')
  const serviceList = services || []
  const history = payments || []

  async function pay() {
    setPaying(true)
    try {
      await api.post('/me/pay', { amount: due })
      toast('Оплата прошла успешно')
      setConfirmOpened(false)
      reloadF()
      reloadP()
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setPaying(false)
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Оплата услуг</Title>
        <Text size="sm" c="dimmed">
          Квартира {user.apartment} · {user.houseAddress}
        </Text>
      </Stack>

      {loadingF ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : errorF ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{errorF}</Alert>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <Stat
            label={`Взнос за ${monthName(curMonth())}`}
            value={rub(monthlyFee)}
            color="blue"
            icon={IconReceipt2}
            hint="ежемесячный взнос дома"
          />
          <Stat
            label="К оплате"
            value={rub(due)}
            color={due > 0 ? 'orange' : 'teal'}
            icon={due > 0 ? IconWallet : IconCircleCheck}
            hint={due > 0 ? 'текущая задолженность' : 'задолженности нет'}
          />
          <Stat
            label="Казна дома"
            value={rub(treasuryInfo.value)}
            color={treasuryInfo.color}
            badge={treasuryInfo.badge}
            icon={IconWallet}
            hint={treasuryInfo.hint}
          />
        </SimpleGrid>
      )}

      <Card withBorder radius="lg" padding="lg" className="hero-card">
        <Group justify="space-between" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Text fw={700} size="lg">Квитанция за {monthName(curMonth())}</Text>
            {finance && !loadingF && !errorF && (
              <Table withTableBorder verticalSpacing="xs" aria-label="Расчёт по квартире">
                <Table.Tbody>
                  {[
                    ['Начислено', monthlyFee],
                    ['Оплачено за период', finance.paid_this_month],
                    ['К доплате', due]
                  ].map(([label, amount]) => (
                    <Table.Tr key={label}>
                      <Table.Th scope="row">{label}</Table.Th>
                      <Table.Td ta="right">{rub(amount)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack>
          <Group gap="sm" wrap="wrap">
            <Button
              variant="light"
              size="md"
              component="a"
              href="/api/me/receipt.pdf"
              target="_blank"
              rel="noopener"
              leftSection={<IconDownload size={18} />}
            >
              Скачать квитанцию
            </Button>
            <Button
              size="md"
              gradient={{ from: 'teal', to: 'cyan', deg: 135 }}
              variant="gradient"
              leftSection={<IconCreditCard size={18} />}
              disabled={due <= 0}
              onClick={() => setConfirmOpened(true)}
            >
              Оплатить {due > 0 ? rub(due) : ''}
            </Button>
          </Group>
        </Group>
      </Card>

      <Card withBorder radius="lg" padding="lg">
        <Group gap="xs" mb="md">
          <ThemeIcon variant="light" color="grape" radius="md" size={30}><IconListDetails size={18} /></ThemeIcon>
          <Text fw={700}>Услуги по дому</Text>
        </Group>
        {loadingS ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : serviceList.length === 0 ? (
          <Text size="sm" c="dimmed">Список услуг пока не сформирован</Text>
        ) : (
          <ScrollArea type="auto" offsetScrollbars>
            <Table verticalSpacing="sm" highlightOnHover miw={420}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Услуга</Table.Th>
                  <Table.Th>Период</Table.Th>
                  <Table.Th ta="right">Стоимость по дому</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {serviceList.map(s => (
                  <Table.Tr key={s.id}>
                    <Table.Td fw={500}>{s.name}</Table.Td>
                    <Table.Td><Badge variant="light" color="gray">{s.period}</Badge></Table.Td>
                    <Table.Td ta="right" fw={600}>{rub(s.total)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        )}
      </Card>

      <Card withBorder radius="lg" padding="lg">
        <Text fw={700} mb="md">История платежей</Text>
        {loadingP ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : history.length === 0 ? (
          <Text size="sm" c="dimmed">Платежей пока не было</Text>
        ) : (
          <ScrollArea type="auto" offsetScrollbars>
            <Table verticalSpacing="sm" highlightOnHover miw={420}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Дата</Table.Th>
                  <Table.Th>Назначение</Table.Th>
                  <Table.Th ta="right">Сумма</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {history.map(p => (
                  <Table.Tr key={p.id}>
                    <Table.Td>{formatDate(p.paid_at)}</Table.Td>
                    <Table.Td>Оплата услуг, кв. {p.apartment_number}</Table.Td>
                    <Table.Td ta="right" fw={600} c="teal">{rub(p.amount)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        )}
      </Card>

      <Modal
        opened={confirmOpened}
        onClose={() => setConfirmOpened(false)}
        title="Подтверждение оплаты"
        centered
        radius="lg"
      >
        <Stack gap="md">
          <Group justify="space-between">
            <Text>Сумма к оплате</Text>
            <Text fw={700} size="lg">{rub(due)}</Text>
          </Group>
          <Divider />
          <Text size="sm" c="dimmed">
            Средства будут зачислены на счёт дома «{user.houseAddress}».
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmOpened(false)}>Отмена</Button>
            <Button loading={paying} onClick={pay} leftSection={<IconCreditCard size={16} />}>
              Оплатить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
