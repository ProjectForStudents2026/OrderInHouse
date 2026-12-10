import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Badge, Button, TextInput, Select,
  SimpleGrid, ThemeIcon, Loader, Alert, ActionIcon, Tooltip
} from '@mantine/core'
import {
  IconUserPlus, IconPhone, IconAlertTriangle, IconTrash, IconUserCheck,
  IconTools, IconBolt, IconDroplet, IconTool
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'

const SPECIALIZATIONS = ['Сантехника', 'Электрика', 'Прочее']

const SPEC_ICON = {
  Сантехника: IconDroplet,
  Электрика: IconBolt,
  Прочее: IconTool
}

const SPEC_COLOR = {
  Сантехника: 'blue',
  Электрика: 'orange',
  Прочее: 'grape'
}

/* Справочник исполнителей дома — данные бэкенда */
export default function Executors() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const { data, loading, error, reload } = useApi(
    `/admin/executors?house_id=${activeHouseId}`,
    !!activeHouseId
  )

  const [fio, setFio] = useState('')
  const [phone, setPhone] = useState('')
  const [specialization, setSpecialization] = useState('Прочее')
  const [sending, setSending] = useState(false)
  const [fieldError, setFieldError] = useState('')

  const list = data || []

  async function addExecutor(e) {
    e.preventDefault()
    if (!fio.trim()) { setFieldError('Укажите ФИО исполнителя'); return }
    setFieldError('')
    setSending(true)
    try {
      await api.post('/admin/executors', {
        house_id: activeHouseId,
        fio: fio.trim(),
        phone: phone.trim() || null,
        specialization,
        status: 'active'
      })
      setFio(''); setPhone(''); setSpecialization('Прочее')
      toast('Исполнитель добавлен')
      reload()
    } catch (err) {
      setFieldError(err.message)
    } finally {
      setSending(false)
    }
  }

  async function toggleStatus(executor) {
    const next = executor.status === 'active' ? 'inactive' : 'active'
    try {
      await api.patch(`/admin/executors/${executor.id}`, { status: next })
      toast(next === 'active' ? 'Исполнитель активен' : 'Исполнитель снят с работы')
      reload()
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  async function remove(executor) {
    try {
      await api.delete(`/admin/executors/${executor.id}`)
      toast('Исполнитель удалён')
      reload()
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Исполнители</Title>
        <Text size="sm" c="dimmed">{activeHouse?.address} · справочник мастеров и подрядчиков дома</Text>
      </Stack>

      <Card withBorder radius="lg" padding="lg">
        <Group gap="xs" mb="md">
          <IconUserPlus size={18} />
          <Text fw={700}>Добавить исполнителя</Text>
        </Group>
        <form onSubmit={addExecutor}>
          <Group align="flex-end" gap="md" wrap="wrap">
            <TextInput
              label="ФИО"
              value={fio}
              onChange={e => setFio(e.currentTarget.value)}
              placeholder="Петров Пётр Петрович"
              error={fieldError}
              w={260}
              aria-label="ФИО исполнителя"
            />
            <TextInput
              label="Телефон"
              value={phone}
              onChange={e => setPhone(e.currentTarget.value)}
              placeholder="+7 900 000-00-00"
              w={200}
              aria-label="Телефон"
            />
            <Select
              label="Специализация"
              data={SPECIALIZATIONS}
              value={specialization}
              onChange={v => setSpecialization(v || 'Прочее')}
              allowDeselect={false}
              w={180}
              aria-label="Специализация"
            />
            <Button type="submit" loading={sending} leftSection={<IconUserPlus size={16} />}>
              Добавить
            </Button>
          </Group>
        </form>
      </Card>

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : error ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
      ) : list.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Text c="dimmed" ta="center">В справочнике пока нет исполнителей</Text>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {list.map(ex => {
            const Icon = SPEC_ICON[ex.specialization] || IconTools
            const active = ex.status === 'active'
            return (
              <Card key={ex.id} withBorder radius="lg" padding="md" className="stat-card">
                <Group justify="space-between" wrap="nowrap" align="flex-start">
                  <Group gap="sm" wrap="nowrap">
                    <ThemeIcon size={40} radius="md" variant="light" color={SPEC_COLOR[ex.specialization] || 'gray'}>
                      <Icon size={22} />
                    </ThemeIcon>
                    <div style={{ minWidth: 0 }}>
                      <Text fw={700} truncate>{ex.fio}</Text>
                      <Badge size="xs" variant="light" color={SPEC_COLOR[ex.specialization] || 'gray'} mt={4}>
                        {ex.specialization}
                      </Badge>
                    </div>
                  </Group>
                  <Badge color={active ? 'teal' : 'gray'} variant={active ? 'filled' : 'light'}>
                    {active ? 'Активен' : 'Не работает'}
                  </Badge>
                </Group>

                {ex.phone && (
                  <Group gap={6} mt="sm" wrap="nowrap">
                    <IconPhone size={15} style={{ opacity: 0.6 }} />
                    <Text size="sm" c="dimmed">{ex.phone}</Text>
                  </Group>
                )}

                <Group justify="space-between" mt="md">
                  <Button
                    size="xs"
                    variant="light"
                    color={active ? 'gray' : 'teal'}
                    leftSection={<IconUserCheck size={15} />}
                    onClick={() => toggleStatus(ex)}
                  >
                    {active ? 'Снять с работы' : 'Вернуть в работу'}
                  </Button>
                  <Tooltip label="Удалить">
                    <ActionIcon variant="subtle" color="red" onClick={() => remove(ex)} aria-label="Удалить исполнителя">
                      <IconTrash size={17} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Card>
            )
          })}
        </SimpleGrid>
      )}
    </Stack>
  )
}
