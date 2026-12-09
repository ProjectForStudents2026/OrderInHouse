import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, Modal, TextInput, Textarea,
  NumberInput, SegmentedControl, Badge, ActionIcon, Table, Collapse
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconPlus, IconTrash, IconChevronDown, IconChevronUp, IconCheck } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { money, rubToKop, today, rid, formatDate } from '../../lib/utils.js'
import { getHouse } from '../../lib/db.js'
import EstimateTable from '../../components/EstimateTable.jsx'

/* Планирование работ и сметы (A6) */
export default function Planning() {
  const { db, update, toast, activeHouseId } = useApp()
  const house = getHouse(db, activeHouseId)
  const works = db.works.filter(w => w.houseId === activeHouseId).sort((a, b) => a.date.localeCompare(b.date))

  const [opened, modal] = useDisclosure(false)
  const [mode, setMode] = useState('cost')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(10000)
  const [items, setItems] = useState([{ name: '', qty: 1, price: 0 }])
  const [errors, setErrors] = useState({})
  const [expanded, setExpanded] = useState(null)
  const [confirmId, setConfirmId] = useState(null)

  const itemsTotal = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0)

  function openForm() {
    setMode('cost'); setTitle(''); setDate(today()); setDescription('')
    setAmount(10000); setItems([{ name: '', qty: 1, price: 0 }]); setErrors({})
    modal.open()
  }

  function closeForm() {
    setErrors({})
    modal.close()
  }

  function setItem(i, patch) {
    setItems(prev => prev.map((it, idx) => idx === i ? { ...it, ...patch } : it))
  }
  function addItem() { setItems(prev => [...prev, { name: '', qty: 1, price: 0 }]) }
  function removeItem(i) { setItems(prev => prev.filter((_, idx) => idx !== i)) }

  function handleSubmit(e) {
    e.preventDefault()
    const err = {}
    if (!title.trim()) err.title = 'Укажите название работы'
    if (!date) err.date = 'Укажите дату'

    let cost = 0
    let cleanItems = []
    if (mode === 'cost') {
      cost = rubToKop(amount)
      if (cost <= 0) err.amount = 'Стоимость должна быть больше нуля'
    } else {
      cleanItems = items.filter(it => it.name.trim() && Number(it.qty) > 0 && Number(it.price) > 0)
      if (!cleanItems.length) err.items = 'Добавьте хотя бы одну позицию'
      cost = cleanItems.reduce((s, it) => s + rubToKop(it.price) * Number(it.qty), 0)
    }

    setErrors(err)
    if (Object.keys(err).length) return

    update(d => {
      d.works.push({
        id: rid(), houseId: activeHouseId, title: title.trim(), date,
        status: 'planned', cost, description: description.trim(),
        items: cleanItems.map(it => ({ name: it.name.trim(), qty: Number(it.qty), price: rubToKop(it.price) }))
      })
    })
    closeForm()
    toast('Работа добавлена в план')
  }

  function markDone(id) {
    update(d => {
      const w = d.works.find(x => x.id === id)
      if (w) w.status = 'done'
    })
    setConfirmId(null)
    toast('Работа отмечена выполненной, стоимость списана из казны')
  }

  function removeWork(id) {
    update(d => { d.works = d.works.filter(w => w.id !== id) })
    toast('Работа удалена')
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" wrap="nowrap">
        <Stack gap={2}>
          <Title order={2}>Работы · {house?.address}</Title>
          <Text size="sm" c="dimmed">Планирование работ и сметы дома</Text>
        </Stack>
        <Button leftSection={<IconPlus size={16} />} onClick={openForm}>Добавить работу</Button>
      </Group>

      {works.length === 0 ? (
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
                    <Badge color={w.status === 'done' ? 'teal' : 'blue'} variant="light">
                      {w.status === 'done' ? 'Выполнена' : 'Запланирована'}
                    </Badge>
                  </Group>
                  <Text size="sm" c="dimmed">{formatDate(w.date)} · {money(w.cost)}</Text>
                  {w.description && <Text size="sm">{w.description}</Text>}
                </Stack>
              </Group>

              <Group justify="space-between" mt="md" gap="xs">
                {w.items && w.items.length > 0 ? (
                  <Button
                    size="xs"
                    variant="subtle"
                    color="gray"
                    onClick={() => setExpanded(expanded === w.id ? null : w.id)}
                    rightSection={expanded === w.id ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
                  >
                    Смета
                  </Button>
                ) : <span />}

                <Group gap="xs">
                  {w.status !== 'done' && (
                    <Button size="sm" color="teal" variant="light" leftSection={<IconCheck size={16} />} onClick={() => setConfirmId(w.id)}>
                      Отметить выполненной
                    </Button>
                  )}
                  <ActionIcon color="red" variant="subtle" size="lg" aria-label="Удалить работу" onClick={() => removeWork(w.id)}>
                    <IconTrash size={18} />
                  </ActionIcon>
                </Group>
              </Group>

              {w.items && w.items.length > 0 && (
                <Collapse in={expanded === w.id}>
                  <Table.ScrollContainer minWidth={420} mt="md">
                    <EstimateTable items={w.items} />
                  </Table.ScrollContainer>
                </Collapse>
              )}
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
              <TextInput
                label="Дата"
                type="date"
                value={date}
                onChange={e => setDate(e.currentTarget.value)}
                error={errors.date}
                withAsterisk
                aria-label="Дата работы"
              />
              <div>
                <Text size="sm" fw={500} mb={4}>Способ оценки</Text>
                <SegmentedControl
                  fullWidth
                  value={mode}
                  onChange={setMode}
                  data={[
                    { value: 'cost', label: 'Стоимость' },
                    { value: 'smeta', label: 'Смета' }
                  ]}
                />
              </div>
            </Group>

            {mode === 'cost' ? (
              <NumberInput
                label="Стоимость, ₽"
                value={amount}
                onChange={setAmount}
                min={1}
                error={errors.amount}
                withAsterisk
                aria-label="Стоимость работы"
              />
            ) : (
              <div>
                <Group justify="space-between" mb={4}>
                  <Text size="sm" fw={500}>Позиции сметы</Text>
                  <Text size="sm" c="dimmed">Итого: <b>{money(rubToKop(itemsTotal))}</b></Text>
                </Group>
                <Stack gap="xs">
                  {items.map((it, i) => (
                    <Group key={i} gap="xs" wrap="nowrap" align="flex-end">
                      <TextInput
                        placeholder="Позиция"
                        value={it.name}
                        onChange={e => setItem(i, { name: e.currentTarget.value })}
                        style={{ flex: 2 }}
                        aria-label="Позиция сметы"
                      />
                      <NumberInput
                        placeholder="Кол-во"
                        value={it.qty}
                        onChange={v => setItem(i, { qty: v })}
                        min={1}
                        w={90}
                        aria-label="Количество"
                      />
                      <NumberInput
                        placeholder="Цена, ₽"
                        value={it.price}
                        onChange={v => setItem(i, { price: v })}
                        min={0}
                        w={120}
                        aria-label="Цена"
                      />
                      <ActionIcon color="red" variant="subtle" size="lg" aria-label="Удалить позицию" onClick={() => removeItem(i)}>
                        <IconTrash size={18} />
                      </ActionIcon>
                    </Group>
                  ))}
                </Stack>
                {errors.items && <Text c="red" size="xs" mt={4}>{errors.items}</Text>}
                <Button mt="xs" size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={addItem}>
                  Добавить позицию
                </Button>
              </div>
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
              <Button type="submit">Сохранить работу</Button>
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
