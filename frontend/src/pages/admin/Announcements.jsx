import { useState } from 'react'
import { Stack, Card, Group, Text, Title, Button, TextInput, Textarea, Select, Loader, Alert, ActionIcon, Tooltip } from '@mantine/core'
import { IconSpeakerphone, IconAlertTriangle, IconTrash, IconClock } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { formatDate } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'

const TTL_OPTIONS = [
  { value: 'none', label: 'Бессрочно' },
  { value: '60', label: 'Через 1 час' },
  { value: '1440', label: 'Через 24 часа' },
  { value: '4320', label: 'Через 3 дня' },
  { value: '10080', label: 'Через 7 дней' }
]

export default function Announcements() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const { data, loading, error, reload } = useApi(
    `/announcements?house_id=${activeHouseId}`,
    !!activeHouseId
  )

  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [ttl, setTtl] = useState('none')
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)

  const list = data || []

  async function handleSubmit(e) {
    e.preventDefault()
    const err = {}
    if (!title.trim()) err.title = 'Укажите заголовок'
    if (!text.trim()) err.text = 'Введите текст объявления'
    setErrors(err)
    if (Object.keys(err).length) return

    setSending(true)
    try {
      await api.post('/announcements', {
        house_id: activeHouseId,
        title: title.trim(),
        body: text.trim(),
        expires_in_minutes: ttl === 'none' ? null : Number(ttl)
      })
      setTitle(''); setText(''); setTtl('none'); setErrors({})
      toast('Объявление опубликовано')
      reload()
    } catch (e2) {
      toast(e2.message, 'err')
    } finally {
      setSending(false)
    }
  }

  async function remove(announcement) {
    try {
      await api.delete(`/announcements/${announcement.id}`)
      toast('Объявление удалено')
      reload()
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Объявления</Title>
        <Text size="sm" c="dimmed">{activeHouse?.address} · новости дома для жильцов</Text>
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
            <Select
              label="Автоматическое удаление"
              description="Объявление исчезнет само по истечении выбранного срока"
              data={TTL_OPTIONS}
              value={ttl}
              onChange={v => setTtl(v || 'none')}
              allowDeselect={false}
              leftSection={<IconClock size={16} />}
              w={{ base: '100%', sm: 280 }}
              aria-label="Автоматическое удаление объявления"
            />
            <Group justify="flex-end">
              <Button type="submit" loading={sending} leftSection={<IconSpeakerphone size={16} />}>Опубликовать</Button>
            </Group>
          </Stack>
        </form>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Text fw={700} mb="md">Все объявления</Text>
        {loading ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : error ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
        ) : list.length === 0 ? (
          <Text c="dimmed" ta="center" py="md">Объявлений пока нет</Text>
        ) : (
          <Stack gap="sm">
            {list.map(a => (
              <Card key={a.id} withBorder radius="md" padding="md">
                <Group justify="space-between" wrap="nowrap" align="flex-start" gap="sm">
                  <Text fw={700} style={{ minWidth: 0 }}>{a.title}</Text>
                  <Tooltip label="Удалить объявление">
                    <ActionIcon variant="subtle" color="red" onClick={() => remove(a)} aria-label="Удалить объявление">
                      <IconTrash size={17} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
                <Text size="sm" mt="xs">{a.body}</Text>
                <Group gap="md" mt="xs" wrap="wrap">
                  <Text size="xs" c="dimmed">{formatDate(a.created_at)}</Text>
                  {a.expires_at && (
                    <Group gap={4} wrap="nowrap">
                      <IconClock size={13} style={{ opacity: 0.6 }} />
                      <Text size="xs" c="dimmed">Удалится: {formatDate(a.expires_at)}</Text>
                    </Group>
                  )}
                </Group>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
