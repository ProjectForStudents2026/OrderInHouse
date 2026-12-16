import { useState } from 'react'
import {
  Card, Stack, Group, Text, Title, Button, Table, Badge, Alert, Modal,
  NumberInput, Loader, ActionIcon
} from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { IconAlertCircle, IconPlus, IconAlertTriangle, IconTrash } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, treasuryState } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import AddressSelect from '../../components/AddressSelect.jsx'

const MAX_ADDRESS = 100

export default function Houses({ onAdded }) {
  const { houses, housesLoading: loading, housesError: error, reloadHouses, activeHouseId, setActiveHouseId, toast } = useApp()
  const isMobile = useMediaQuery('(max-width: 48em)')
  const [opened, modal] = useDisclosure(false)

  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [street, setStreet] = useState('')
  const [house, setHouse] = useState('')
  const [cityFias, setCityFias] = useState('')
  const [streetFias, setStreetFias] = useState('')
  const [apartments, setApartments] = useState(10)
  const [monthlyFee, setMonthlyFee] = useState(5000)
  const [margin, setMargin] = useState(5)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const rows = [...houses].sort((a, b) => a.address.localeCompare(b.address, 'ru'))

  function openForm() {
    setAddress(''); setCity(''); setStreet(''); setHouse(''); setCityFias(''); setStreetFias('')
    setApartments(10); setMonthlyFee(5000); setMargin(5); setErrors({})
    modal.open()
  }

  function validate() {
    const e = {}
    if (!address.trim()) e.address = 'Укажите адрес'
    else if (address.length > MAX_ADDRESS) e.address = `Адрес не длиннее ${MAX_ADDRESS} символов`
    else if (houses.some(h => h.address.toLowerCase() === address.toLowerCase())) {
      e.address = 'Дом с таким адресом уже в управлении'
    }
    if (!(apartments >= 1 && apartments <= 500)) e.apartments = 'Число квартир: от 1 до 500'
    if (!(monthlyFee > 0)) e.monthlyFee = 'Укажите взнос больше нуля'
    if (!(margin >= 0 && margin <= 50)) e.margin = 'Маржа: от 0 до 50%'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    setSaving(true)
    try {
      if (!streetFias) {
        const params = new URLSearchParams({ street: street.trim() })
        if (cityFias) params.set('city_fias_id', cityFias)
        else params.set('city', city.trim())
        const check = await api.get(`/address/verify-street?${params.toString()}`)
        if (check && check.valid === false) {
          setErrors({ address: 'Улица не найдена в указанном городе. Выберите адрес из подсказок.' })
          return
        }
      }

      const created = await api.post('/houses', {
        address: address.trim(),
        apartments_count: Number(apartments),
        monthly_fee: Number(monthlyFee),
        margin_percent: Number(margin)
      })
      await reloadHouses()
      setActiveHouseId(created.id)
      modal.close()
      toast('Дом добавлен')
      onAdded?.()
    } catch (err) {
      setErrors({ address: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/houses/${deleteTarget.id}`)
      const list = await reloadHouses()
      if (!list.some(h => h.id === activeHouseId)) {
        setActiveHouseId(list.length ? list[0].id : null)
      }
      setDeleteTarget(null)
      toast('Дом удалён')
      onAdded?.()
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setDeleting(false)
    }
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

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : error ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
      ) : (
        <>
          {houses.length === 1 && (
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
                      <Group justify="space-between"><Text size="sm" c="dimmed">Квартир</Text><Text size="sm">{h.apartments_count}</Text></Group>
                      <Group justify="space-between"><Text size="sm" c="dimmed">Взнос/мес.</Text><Text size="sm">{rub(h.monthly_fee)}</Text></Group>
                      <Group justify="space-between"><Text size="sm" c="dimmed">Маржа УК</Text><Text size="sm">{h.margin_percent}%</Text></Group>
                      <Group justify="space-between"><Text size="sm" c="dimmed">Жильцов</Text><Text size="sm">{h.residents_count}</Text></Group>
                      <Group justify="space-between">
                        <Text size="sm" c="dimmed">Казна</Text>
                        <Group gap={6}>
                          <Text size="sm" c={treasuryState(h.treasury).color} fw={600}>{rub(h.treasury)}</Text>
                          {h.treasury < 0 && <Badge size="xs" color="red" variant="light">Дефицит</Badge>}
                        </Group>
                      </Group>
                    </Stack>
                    {h.id !== activeHouseId && (
                      <Button mt="md" variant="light" fullWidth onClick={() => setActiveHouseId(h.id)}>Открыть</Button>
                    )}
                    <Button
                      mt="md"
                      variant="light"
                      color="red"
                      fullWidth
                      leftSection={<IconTrash size={16} />}
                      onClick={() => setDeleteTarget(h)}
                    >
                      Удалить дом
                    </Button>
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
                      <Table.Td ta="right">{h.apartments_count}</Table.Td>
                      <Table.Td ta="right">{rub(h.monthly_fee)}</Table.Td>
                      <Table.Td ta="right">{h.margin_percent}%</Table.Td>
                      <Table.Td ta="right">{h.residents_count}</Table.Td>
                      <Table.Td ta="right">
                        <Group justify="flex-end" gap={6} wrap="nowrap">
                          <Text size="sm" fw={600} c={treasuryState(h.treasury).color}>{rub(h.treasury)}</Text>
                          {h.treasury < 0 && <Badge size="xs" color="red" variant="light">Дефицит</Badge>}
                        </Group>
                      </Table.Td>
                      <Table.Td ta="right">
                        <Group justify="flex-end" gap="xs" wrap="nowrap">
                          {h.id === activeHouseId
                            ? <Badge color="teal">Текущий</Badge>
                            : <Button size="xs" variant="light" onClick={() => setActiveHouseId(h.id)}>Открыть</Button>}
                          <ActionIcon
                            color="red"
                            variant="subtle"
                            aria-label="Удалить дом"
                            onClick={() => setDeleteTarget(h)}
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </>
      )}

      <Modal opened={opened} onClose={modal.close} title="Добавить новый дом" centered size="md">
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <AddressSelect
              value={address}
              onChange={({ address: a, city: c, street: s, house: h, cityFias: cf, streetFias: sf }) => {
                setAddress(a); setCity(c); setStreet(s); setHouse(h)
                setCityFias(cf); setStreetFias(sf)
              }}
              error={errors.address}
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
              <Button type="submit" loading={saving}>Добавить дом</Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal
        opened={!!deleteTarget}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        title="Удалить дом?"
        centered
        size="md"
      >
        <Stack gap="md">
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
            Дом «{deleteTarget?.address}» будет удалён вместе со всеми данными:
            жильцами ({deleteTarget?.residents_count}), заявками, платежами,
            объявлениями, работами и исполнителями. Действие необратимо.
          </Alert>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDeleteTarget(null)} disabled={deleting}>Отмена</Button>
            <Button color="red" loading={deleting} onClick={confirmDelete}>Удалить дом</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
