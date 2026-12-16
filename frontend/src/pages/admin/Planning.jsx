import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, Modal, TextInput, Textarea,
  NumberInput, Badge, Loader, Alert, SimpleGrid, Divider
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconPlus, IconCheck, IconAlertTriangle, IconWallet, IconCalendarEvent } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub, today, formatDate, workStatusColor, workStatusLabel, treasuryState } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import Stat from '../../components/Stat.jsx'

export default function Planning() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const { data, loading, error, reload } = useApi(
    `/admin/works?house_id=${activeHouseId}`,
    !!activeHouseId
  )
  const { data: summary, reload: reloadSummary } = useApi(
    `/finance/summary?house_id=${activeHouseId}`,
    !!activeHouseId
  )
  const works = (data || []).slice().sort((a, b) => (b.planned_date || '').localeCompare(a.planned_date || ''))

  const treasuryAmount = summary?.treasury ?? 0
  const treasuryInfo = treasuryState(treasuryAmount)
  const plannedTotal = works.filter(w => w.status !== 'completed').reduce((s, w) => s + (w.cost || 0), 0)
  const afterPlanned = treasuryAmount - plannedTotal

  const [opened, modal] = useDisclosure(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(10000)
  const [errors, setErrors] = useState({})
  const [confirmWork, setConfirmWork] = useState(null)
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
      setConfirmWork(null)
      toast('Работа отмечена выполненной')
      reload()
      reloadSummary()
    } catch (e2) {
      toast(e2.message, 'err')
    }
  }

  const confirmInsufficient = confirmWork ? confirmWork.cost > treasuryAmount : false
  const confirmRemainder = confirmWork ? treasuryAmount - confirmWork.cost : 0

  return (
    <Stack gap="lg">
      <Group justify="space-between" wrap="wrap" gap="sm">
        <Stack gap={2}>
          <Title order={2}>Работы</Title>
          <Text size="sm" c="dimmed">{activeHouse?.address} · планирование работ дома и контроль казны</Text>
        </Stack>
        <Button leftSection={<IconPlus size={16} />} onClick={openForm}>Добавить работу</Button>
      </Group>

      {summary && (
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <Stat
            label="Казна дома"
            value={rub(treasuryInfo.value)}
            color={treasuryInfo.color}
            badge={treasuryInfo.badge}
            icon={IconWallet}
            hint={treasuryInfo.hint}
          />
          <Stat
            label="В плане работ"
            value={rub(plannedTotal)}
            color="blue"
            icon={IconCalendarEvent}
            hint={`запланировано работ: ${works.filter(w => w.status !== 'completed').length}`}
          />
          <Stat
            label="Прогноз остатка"
            value={rub(afterPlanned)}
            color={afterPlanned < 0 ? 'orange' : 'teal'}
            badge={afterPlanned < 0 ? 'Нужно пополнение' : null}
            hint={afterPlanned < 0 ? `не хватит ${rub(Math.abs(afterPlanned))} на весь план` : 'хватает на все плановые работы'}
          />
        </SimpleGrid>
      )}

      {treasuryInfo.isDeficit && (
        <Alert color="red" variant="light" radius="lg" icon={<IconAlertTriangle size={18} />} title="Казна дома в минусе">
          Дефицит составляет {rub(Math.abs(treasuryInfo.value))}. Списание выполненных работ заблокировано до пополнения казны через раздел «Платежи».
        </Alert>
      )}

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : error ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
      ) : works.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Text c="dimmed" ta="center">Работы не запланированы</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          {works.map(w => {
            const lack = w.status !== 'completed' && summary ? w.cost - Math.max(0, treasuryAmount) : 0
            const cannotAfford = w.status !== 'completed' && summary && w.cost > treasuryAmount
            return (
              <Card key={w.id} withBorder radius="lg" padding="md">
                <Group justify="space-between" wrap="wrap" gap="sm" align="flex-start">
                  <Stack gap={4} style={{ minWidth: 0 }}>
                    <Group gap="xs" wrap="wrap">
                      <Text fw={700}>{w.title}</Text>
                      <Badge color={workStatusColor(w.status)} variant="light">{workStatusLabel(w.status)}</Badge>
                      {cannotAfford && (
                        <Badge color="red" variant="light">
                          Не хватает {rub(lack)}
                        </Badge>
                      )}
                    </Group>
                    <Text size="sm" c="dimmed">{formatDate(w.planned_date)} · {rub(w.cost)}</Text>
                    {w.description && <Text size="sm">{w.description}</Text>}
                  </Stack>

                  {w.status !== 'completed' && (
                    <Button
                      size="sm"
                      color={cannotAfford ? 'orange' : 'teal'}
                      variant="light"
                      leftSection={<IconCheck size={16} />}
                      onClick={() => setConfirmWork(w)}
                    >
                      Отметить выполненной
                    </Button>
                  )}
                </Group>
              </Card>
            )
          })}
        </Stack>
      )}

      <Modal opened={opened} onClose={closeForm} title="Добавить работу" centered size="lg" radius="lg">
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
                    width: '100%', height: 36, padding: '0 10px', borderRadius: 6,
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

            {summary && Number(amount) > treasuryAmount && (
              <Alert color="orange" variant="light" icon={<IconAlertTriangle size={16} />}>
                Сейчас в казне {rub(treasuryAmount)} — работу можно добавить в план, но списать получится только после пополнения казны (чтобы баланс не ушёл в минус).
              </Alert>
            )}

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

      <Modal opened={confirmWork !== null} onClose={() => setConfirmWork(null)} title="Отметить работу выполненной?" centered size="sm" radius="lg">
        {confirmWork && (
          <Stack gap="sm">
            <Text size="sm" fw={600}>{confirmWork.title}</Text>
            <Stack gap={4}>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Казна сейчас</Text>
                <Text size="sm" fw={600} c={treasuryInfo.color}>{rub(treasuryAmount)}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Стоимость работы</Text>
                <Text size="sm" fw={600}>−{rub(confirmWork.cost)}</Text>
              </Group>
              <Divider />
              <Group justify="space-between">
                <Text size="sm" fw={600}>Остаток после списания</Text>
                <Text size="sm" fw={700} c={confirmRemainder < 0 ? 'red' : 'teal'}>{rub(confirmRemainder)}</Text>
              </Group>
            </Stack>

            {confirmInsufficient ? (
              <Alert color="red" variant="light" icon={<IconAlertTriangle size={16} />}>
                Недостаточно средств в казне: баланс уйдёт в минус на {rub(Math.abs(confirmRemainder))}. Сначала пополните казну в разделе «Платежи».
              </Alert>
            ) : (
              <Text size="xs" c="dimmed">Стоимость будет списана из казны дома.</Text>
            )}

            <Group justify="flex-end" mt="xs">
              <Button variant="default" onClick={() => setConfirmWork(null)}>Отмена</Button>
              <Button color="teal" disabled={confirmInsufficient} onClick={() => markDone(confirmWork.id)}>
                Списать и завершить
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  )
}
