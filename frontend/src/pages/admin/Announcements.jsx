import { useState } from 'react'
import { Stack, Card, Group, Text, Title, Button, TextInput, Textarea, Loader, Alert } from '@mantine/core'
import { IconSpeakerphone, IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { formatDate } from '../../lib/utils.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'

/* Объявления дома — данные бэкенда */
export default function Announcements() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const { data, loading, error, reload } = useApi(
    `/announcements?house_id=${activeHouseId}`,
    !!activeHouseId
  )

  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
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
        body: text.trim()
      })
      setTitle(''); setText(''); setErrors({})
      toast('Объявление опубликовано')
      reload()
    } catch (e2) {
      toast(e2.message, 'err')
    } finally {
      setSending(false)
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
                <Text fw={700}>{a.title}</Text>
                <Text size="sm" mt="xs">{a.body}</Text>
                <Text size="xs" c="dimmed" mt="xs">{formatDate(a.created_at)}</Text>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
