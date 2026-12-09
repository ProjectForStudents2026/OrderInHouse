import { useState } from 'react'
import {
  Card, Stack, Group, Text, Title, Button, Table, Badge, Alert, Modal,
  TextInput, NumberInput, Tooltip
} from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { IconAlertCircle, IconTrash, IconPlus } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { money, rubToKop } from '../../lib/utils.js'
import { newHouse, treasury, servicesTemplateFor } from '../../lib/db.js'

const MAX_ADDRESS = 100

export default function Houses({ onAdded }) {
  const { db, update, toast, activeHouseId, setActiveHouseId, reset } = useApp()
  const isMobile = useMediaQuery('(max-width: 48em)')
  const [opened, modal] = useDisclosure(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const [address, setAddress] = useState('')
  const [apartments, setApartments] = useState(10)
  const [monthlyFee, setMonthlyFee] = useState(5000)
  const [margin, setMargin] = useState(5)
  const [errors, setErrors] = useState({})

  const rows = [...db.houses].sort((a, b) => a.address.localeCompare(b.address, 'ru'))

  function openForm() {
    setAddress(''); setApartments(10); setMonthlyFee(5000); setMargin(5); setErrors({})
    modal.open()
  }

  function validate() {
    const e = {}
    const addr = address.trim()
    if (!addr) e.address = 'Укажите адрес дома'
    else if (addr.length > MAX_ADDRESS) e.address = `Не более ${MAX_ADDRESS} символов`
    else if (db.houses.some(h => h.address.toLowerCase() === addr.toLowerCase())) {
      e.address = 'Дом с таким адресом уже в управлении'
    }
    if (!(apartments >= 1 && apartments <= 500)) e.apartments = 'Число квартир: от 1 до 500'
    if (!(monthlyFee > 0)) e.monthlyFee = 'Укажите взнос больше нуля'
    if (!(margin >= 0 && margin <= 50)) e.margin = 'Маржа: от 0 до 50%'
    return e
  }

  function handleSubmit(e) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    const h = newHouse({
      address: address.trim(),
      apartments,
      monthlyFee: rubToKop(monthlyFee),
      ukMarginPercent: margin
    })
    update(d => {
      d.houses.push(h)
      // каждому новому дому — стандартный набор услуг (раздел 10 ТЗ)
      d.services.push(...servicesTemplateFor(h.id))
    })
    setActiveHouseId(h.id)
    modal.close()
    toast('Дом добавлен')
    onAdded?.()
  }

  function approvedCount(houseId) {
    return db.residents.filter(r => r.houseId === houseId && r.status === 'approved').length
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" wrap="nowrap">
        <Stack gap={2}>
          <Title order={2}>Дома в управлении</Title>
          <Text size="sm" c="dimmed">Переключаться между домами можно в шапке</Text>
        </Stack>
        <Button leftSection={<IconPlus size={16} />} onClick={openForm}>Добавить дом</Button>
      </Group>

      {db.houses.length === 1 && (
        <Alert color="blue" variant="light" icon={<IconAlertCircle size={18} />}>
          Пока в управлении один дом. Добавьте второй, чтобы проверить переключение между домами.
        </Alert>
      )}

      <Card withBorder radius="md" padding={isMobile ? 'md' : 0}>
        {isMobile ? (
          <Stack gap="md">
            {rows.map(h => (
              <Card key={h.id} withBorder radius="md" padding="md">
                <Group justify="space-between" mb="xs">
                  <Text fw={700}>{h.address}</Text>
                  {h.id === activeHouseId && <Badge color="teal">Текущий</Badge>}
                </Group>
                <Stack gap={4}>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Квартир</Text><Text size="sm">{h.apartments}</Text></Group>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Взнос/мес.</Text><Text size="sm">{money(h.monthlyFee)}</Text></Group>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Маржа УК</Text><Text size="sm">{h.ukMarginPercent}%</Text></Group>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Жильцов</Text><Text size="sm">{approvedCount(h.id)}</Text></Group>
                  <Group justify="space-between"><Text size="sm" c="dimmed">Казна</Text><Text size="sm" c="teal" fw={600}>{money(treasury(db, h.id))}</Text></Group>
                </Stack>
                {h.id !== activeHouseId && (
                  <Button mt="md" variant="light" fullWidth onClick={() => setActiveHouseId(h.id)}>Открыть</Button>
                )}
              </Card>
            ))}
          </Stack>
        ) : (
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Адрес</Table.Th>
                <Table.Th ta="right">Квартир</Table.Th>
                <Table.Th ta="right">Взнос/мес.</Table.Th>
                <Table.Th ta="right">Маржа УК</Table.Th>
                <Table.Th ta="right">Жильцов</Table.Th>
                <Table.Th ta="right">Казна</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map(h => (
                <Table.Tr key={h.id}>
                  <Table.Td fw={600}>{h.address}</Table.Td>
                  <Table.Td ta="right">{h.apartments}</Table.Td>
                  <Table.Td ta="right">{money(h.monthlyFee)}</Table.Td>
                  <Table.Td ta="right">{h.ukMarginPercent}%</Table.Td>
                  <Table.Td ta="right">{approvedCount(h.id)}</Table.Td>
                  <Table.Td ta="right">{money(treasury(db, h.id))}</Table.Td>
                  <Table.Td ta="right">
                    {h.id === activeHouseId
                      ? <Badge color="teal">Текущий</Badge>
                      : <Button size="xs" variant="light" onClick={() => setActiveHouseId(h.id)}>Открыть</Button>}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Group>
        <Tooltip label="Вернуть демонстрационные данные">
          <Button variant="subtle" color="gray" leftSection={<IconTrash size={16} />} onClick={() => setConfirmReset(true)}>
            Сбросить демо-данные
          </Button>
        </Tooltip>
      </Group>

      {/* Форма добавления дома (A6) */}
      <Modal opened={opened} onClose={modal.close} title="Добавить новый дом" centered size="md">
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Адрес дома"
              value={address}
              onChange={e => setAddress(e.currentTarget.value)}
              error={errors.address}
              placeholder="Например, ул. Садовая, 11"
              maxLength={MAX_ADDRESS}
              withAsterisk
              aria-label="Адрес дома"
            />
            <Group grow align="flex-start">
              <NumberInput
                label="Квартир"
                value={apartments}
                onChange={setApartments}
                min={1}
                max={500}
                error={errors.apartments}
                withAsterisk
                aria-label="Количество квартир"
              />
              <NumberInput
                label="Взнос/мес., ₽"
                value={monthlyFee}
                onChange={setMonthlyFee}
                min={1}
                error={errors.monthlyFee}
                withAsterisk
                aria-label="Взнос в месяц"
              />
            </Group>
            <NumberInput
              label="Маржа УК, %"
              value={margin}
              onChange={setMargin}
              min={0}
              max={50}
              error={errors.margin}
              aria-label="Маржа УК"
            />
            <Group justify="flex-end">
              <Button variant="default" onClick={modal.close}>Отмена</Button>
              <Button type="submit">Добавить дом</Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* Подтверждение сброса демо-данных */}
      <Modal opened={confirmReset} onClose={() => setConfirmReset(false)} title="Сбросить демо-данные?" centered size="sm">
        <Stack>
          <Text size="sm">Все изменения будут потеряны, данные вернутся к исходным двум домам.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmReset(false)}>Отмена</Button>
            <Button color="red" onClick={() => { reset(); setConfirmReset(false) }}>Сбросить</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
