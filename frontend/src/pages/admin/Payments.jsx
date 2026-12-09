import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, Select, NumberInput,
  SimpleGrid, Table
} from '@mantine/core'
import { useApp } from '../../context/AppContext.jsx'
import { money, rubToKop, kopToRub, curMonth, monthName, today, rid } from '../../lib/utils.js'
import { treasury, houseApartments, getHouse } from '../../lib/db.js'
import Stat from '../../components/Stat.jsx'

/* Платежи текущего дома (A6) */
export default function Payments() {
  const { db, update, toast, activeHouseId } = useApp()

  const house = getHouse(db, activeHouseId)
  const apartments = houseApartments(house)
  const housePayments = db.payments.filter(p => p.houseId === activeHouseId)

  const [apartment, setApartment] = useState(apartments[0] || '1')
  const [amount, setAmount] = useState(kopToRub(house?.monthlyFee || 0))
  const [month, setMonth] = useState(curMonth())

  const m = curMonth()
  const monthOptions = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i)
    return d.toISOString().slice(0, 7)
  })
  const total = housePayments.reduce((s, p) => s + p.amount, 0)
  const paidCount = new Set(housePayments.filter(p => p.month === m).map(p => p.apartment)).size

  const history = [...housePayments].sort((a, b) => b.date.localeCompare(a.date))

  function handleSubmit(e) {
    e.preventDefault()
    const kop = rubToKop(amount)
    if (kop <= 0) { toast('Введите сумму платежа', 'err'); return }
    if (!/^\d{4}-\d{2}$/.test(month)) { toast('Месяц укажите в формате ГГГГ-ММ', 'err'); return }

    update(d => {
      d.payments.push({ id: rid(), houseId: activeHouseId, apartment, amount: kop, month, date: today() })
    })
    toast('Платёж внесён. Казна дома: ' + money(treasury(db, activeHouseId) + kop))
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Платежи · {house?.address}</Title>
        <Text size="sm" c="dimmed">Внесение взносов и история поступлений</Text>
      </Stack>

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Stat label="Казна дома" value={money(treasury(db, activeHouseId))} color="teal" />
        <Stat label="Всего внесено" value={money(total)} color="blue" />
        <Stat label={`Оплатили за ${monthName(m)}`} value={`${paidCount} / ${house?.apartments || 0}`} hint="квартир" />
      </SimpleGrid>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb={4}>Внесение платежа</Text>
        <Text size="sm" c="dimmed" mb="md">Сумма по умолчанию равна взносу дома</Text>
        <form onSubmit={handleSubmit}>
          <Group align="flex-end" gap="md" wrap="wrap">
            <Select
              label="Квартира"
              data={apartments.map(a => ({ value: a, label: 'Кв. ' + a }))}
              value={apartment}
              onChange={v => v && setApartment(v)}
              allowDeselect={false}
              searchable
              w={160}
              aria-label="Квартира"
            />
            <NumberInput
              label="Сумма, ₽"
              value={amount}
              onChange={setAmount}
              min={1}
              w={160}
              aria-label="Сумма платежа"
            />
            <Select
              label="Месяц"
              data={monthOptions.map(mo => ({ value: mo, label: monthName(mo) }))}
              value={month}
              onChange={v => v && setMonth(v)}
              allowDeselect={false}
              w={180}
              aria-label="Месяц"
            />
            <Button type="submit">Внести платёж</Button>
          </Group>
        </form>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">История платежей</Text>
        {history.length === 0 ? (
          <Text c="dimmed" ta="center" py="md">Платежей пока нет</Text>
        ) : (
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Дата</Table.Th>
                <Table.Th>Квартира</Table.Th>
                <Table.Th>Месяц</Table.Th>
                <Table.Th ta="right">Сумма</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {history.map(p => (
                <Table.Tr key={p.id}>
                  <Table.Td>{p.date}</Table.Td>
                  <Table.Td>Кв. {p.apartment}</Table.Td>
                  <Table.Td>{monthName(p.month)}</Table.Td>
                  <Table.Td ta="right" fw={600}>{money(p.amount)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </Stack>
  )
}
