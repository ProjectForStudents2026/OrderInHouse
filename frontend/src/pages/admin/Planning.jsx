import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, Modal, TextInput, Textarea,
  NumberInput, Badge, Loader, Alert
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconPlus, IconCheck, IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, today, formatDate, workStatusColor, workStatusLabel } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'

/* Планирование работ дома — данные бэкенда */
export default function Planning() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const { data, loading, error, reload } = useApi(
    `/admin/works?house_id=${activeHouseId}`,
    !!activeHouseId
  )
  const works = (data || []).slice().sort((a, b) => (b.planned_date || '').localeCompare(a.planned_date || ''))

  const [opened, modal] = useDisclosure(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(10000)
  const [errors, setErrors] = useState({})
  const [confirmId, setConfirmId] = useState(null)
  const [saving, setSaving] = useState(false)

  function openForm() {
    setTitle(''); setDate(today()); setDescription(''); setAmount(10000); setErrors({})
    modal.open()
  }

  function closeForm() { setErrors({}); modal.close() }

  async function handleSubmit(e) {
    e.preventDefault()
    const err = {}
    if (!title.trim()) err.title = 'Укажите название работы'
    if (!date) err.date = 'Укажите дату'
    if (!(Number(amount) > 0)) err.amount = 'Стоимость должна быть больше нуля'
    setErrors(err)
    if (Object.keys(err).length) return

    setSaving(true)
    try {
      await api.post('/admin/works', {
        house_id: activeHouseId,
        title: title.trim(),
        planned_date: date,
        cost: Number(amount),
        description: description.trim()
      })
      closeForm()
      toast('Работа добавлена в план')
      reload()
    } catch (e2) {
      toast(e2.message, 'err')
    } finally {
      setSaving(false)
    }
  }

  async function markDone(id) {
    try {
      await api.patch(`/admin/works/${id}`, { status: 'completed' })
      setConfirmId(null)
      toast('Работа отмечена выполненной')
      reload()
    } catch (e2) {
      toast(e2.message, 'err')
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" wrap="nowrap">
        <Stack gap={2}>
          <Title order={2}>Работы</Title>
          <Text size="sm" c="dimmed">{activeHouse?.address} · планирование работ дома</Text>
        </Stack>
        <Button leftSection={<IconPlus size={16} />} onClick={openForm}>Добавить работу</Button>
      </Group>

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : error ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
      ) : works.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Text c="dimmed" ta="center">Работы не запланированы</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          {works.map(w => (
            <Card key={w.id} withBorder radius="md" padding="md">
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <Stack gap={4}>
                  <Group gap="xs">
                    <Text fw={700}>{w.title}</Text>
                    <Badge color={workStatusColor(w.status)} variant="light">{workStatusLabel(w.status)}</Badge>
                  </Group>
                  <Text size="sm" c="dimmed">{formatDate(w.planned_date)} · {rub(w.cost)}</Text>
                  {w.description && <Text size="sm">{w.description}</Text>}
                </Stack>

                {w.status !== 'completed' && (
                  <Button size="sm" color="teal" variant="light" leftSection={<IconCheck size={16} />} onClick={() => setConfirmId(w.id)}>
                    Отметить выполненной
                  </Button>
                )}
              </Group>
            </Card>
          ))}
        </Stack>
      )}

      {/* Добавление работы */}
      <Modal opened={opened} onClose={closeForm} title="Добавить работу" centered size="lg">
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Название работы"
              value={title}
              onChange={e => setTitle(e.currentTarget.value)}
              error={errors.title}
              placeholder="Например, ремонт подъезда"
              withAsterisk
              aria-label="Название работы"
            />
            <Group grow align="flex-start">
              <div>
                <Text size="sm" fw={500} mb={6}>Дата</Text>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  aria-label="Дата работы"
                  style={{
                    width: '100%', height: 36, padding: '0 10px', borderRadius: 4,
                    border: '1px solid var(--mantine-color-default-border)',
                    background: 'var(--mantine-color-body)', color: 'inherit'
                  }}
                />
                {errors.date && <Text c="red" size="xs" mt={4}>{errors.date}</Text>}
              </div>
              <NumberInput
                label="Стоимость, ₽"
                value={amount}
                onChange={setAmount}
                min={1}
                error={errors.amount}
                withAsterisk
                aria-label="Стоимость работы"
              />
            </Group>

            <Textarea
              label="Описание"
              value={description}
              onChange={e => setDescription(e.currentTarget.value)}
              placeholder="Краткое описание работ…"
              autosize
              minRows={2}
              aria-label="Описание работы"
            />

            <Group justify="flex-end">
              <Button variant="default" onClick={closeForm}>Отмена</Button>
              <Button type="submit" loading={saving}>Сохранить работу</Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* Подтверждение выполнения */}
      <Modal opened={confirmId !== null} onClose={() => setConfirmId(null)} title="Отметить работу выполненной?" centered size="sm">
        <Stack>
          <Text size="sm">Стоимость будет списана из казны дома.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmId(null)}>Отмена</Button>
            <Button color="teal" onClick={() => markDone(confirmId)}>Списать и завершить</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
