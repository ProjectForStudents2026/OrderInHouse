import { useState } from 'react'
import { Stack, Card, Group, Text, Title, Button, TextInput, Textarea, Checkbox, Badge } from '@mantine/core'
import { IconSpeakerphone } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { today, rid, formatDate } from '../../lib/utils.js'
import { getHouse } from '../../lib/db.js'

/* Объявления дома / для всех домов (A6) */
export default function Announcements() {
  const { db, update, toast, activeHouseId } = useApp()
  const house = getHouse(db, activeHouseId)

  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [allHouses, setAllHouses] = useState(false)
  const [errors, setErrors] = useState({})

  const list = [...db.announcements].sort((a, b) => b.date.localeCompare(a.date))

  function handleSubmit(e) {
    e.preventDefault()
    const err = {}
    if (!title.trim()) err.title = 'Укажите заголовок'
    if (!text.trim()) err.text = 'Введите текст объявления'
    setErrors(err)
    if (Object.keys(err).length) return

    const houseId = allHouses ? null : activeHouseId
    update(d => {
      d.announcements.push({
        id: rid(), houseId, title: title.trim(), text: text.trim(),
        date: today(), type: 'info'
      })
      // объявление «во все дома» уведомляет каждого одобренного жильца (B7)
      const targets = d.residents.filter(r => r.status === 'approved' && (houseId === null || r.houseId === houseId))
      targets.forEach(r => {
        d.notifications.push({ id: rid(), residentId: r.id, text: title.trim(), date: today(), read: false })
      })
    })
    setTitle(''); setText(''); setAllHouses(false); setErrors({})
    toast(allHouses ? 'Объявление отправлено во все дома' : 'Объявление опубликовано')
  }

  function houseLabel(houseId) {
    if (houseId === null) return 'Все дома'
    return getHouse(db, houseId)?.address || '—'
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Объявления</Title>
        <Text size="sm" c="dimmed">Новости для текущего дома или сразу для всех</Text>
      </Stack>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">Новое объявление</Text>
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Заголовок"
              value={title}
              onChange={e => setTitle(e.currentTarget.value)}
              error={errors.title}
              placeholder="Например, плановое отключение воды"
              withAsterisk
              aria-label="Заголовок объявления"
            />
            <Textarea
              label="Текст объявления"
              value={text}
              onChange={e => setText(e.currentTarget.value)}
              error={errors.text}
              placeholder="Опишите объявление…"
              autosize
              minRows={3}
              withAsterisk
              aria-label="Текст объявления"
            />
            <Checkbox
              checked={allHouses}
              onChange={e => setAllHouses(e.currentTarget.checked)}
              label="Во все дома"
              aria-label="Опубликовать во все дома"
            />
            <Group justify="flex-end">
              <Button type="submit" leftSection={<IconSpeakerphone size={16} />}>Опубликовать</Button>
            </Group>
          </Stack>
        </form>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">Все объявления</Text>
        {list.length === 0 ? (
          <Text c="dimmed" ta="center" py="md">Объявлений пока нет</Text>
        ) : (
          <Stack gap="sm">
            {list.map(a => (
              <Card key={a.id} withBorder radius="md" padding="md">
                <Group justify="space-between" wrap="nowrap" align="flex-start">
                  <Text fw={700}>{a.title}</Text>
                  <Group gap="xs">
                    {a.houseId === null
                      ? <Badge color="gray" variant="light">Для всех домов</Badge>
                      : <Badge color="teal" variant="light">{houseLabel(a.houseId)}</Badge>}
                  </Group>
                </Group>
                <Text size="sm" mt="xs">{a.text}</Text>
                <Text size="xs" c="dimmed" mt="xs">{formatDate(a.date)}</Text>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
