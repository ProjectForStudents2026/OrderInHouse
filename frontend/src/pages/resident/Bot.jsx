import { useEffect, useRef, useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, TextInput, ScrollArea,
  Paper
} from '@mantine/core'
import { IconSend } from '@tabler/icons-react'
import { api } from '../../lib/api.js'

const GREETING = 'Здравствуйте! Я помогу с работами по дому и вашими заявками. Спросите, например: «Какие работы запланированы?», «Статус моих заявок».'

const SUGGESTIONS = [
  'Какие работы запланированы?',
  'Статус моих заявок',
  'Как подать заявку?'
]

const STORAGE_KEY = 'yd.botChat'

function loadMessages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length) return parsed
    }
  } catch {  }
  return [{ role: 'bot', text: GREETING }]
}

export default function Bot() {
  const [messages, setMessages] = useState(loadMessages)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const viewport = useRef(null)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)) } catch {  }
  }, [messages])

  useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight
  }, [messages, loading])

  async function send(question) {
    const q = String(question ?? text).trim()
    if (!q || loading) return
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setText('')
    setLoading(true)
    try {
      const res = await api.post('/bot/ask', { question: q })
      setMessages(prev => [...prev, { role: 'bot', text: res.answer }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', text: 'Не удалось получить ответ: ' + err.message }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Чат-бот «Ясный Дом»</Title>
        <Text size="sm" c="dimmed">Задайте вопрос о работах по дому и статусе ваших заявок</Text>
        <Text size="xs" c="dimmed" mt={4}>
          Это нейросеть — она может ошибаться. Проверяйте важную информацию.
        </Text>
        <Text size="xs" c="dimmed" mt={4}>
          beta v2.1 14.12.2026
        </Text>
      </Stack>

      <Card withBorder radius="md" padding="lg">
        <ScrollArea.Autosize mah={380} viewportRef={viewport} type="auto">
          <Stack gap="sm" pr="md">
            {messages.map((m, i) => (
              <Group key={i} justify={m.role === 'user' ? 'flex-end' : 'flex-start'} wrap="nowrap">
                <Paper
                  radius="md"
                  p="sm"
                  maw="80%"
                  bg={m.role === 'user' ? 'var(--mantine-color-teal-6)' : 'var(--mantine-color-default-hover)'}
                  c={m.role === 'user' ? 'white' : undefined}
                >
                  <Text size="sm" style={{ whiteSpace: 'pre-line' }}>{m.text}</Text>
                </Paper>
              </Group>
            ))}
            {loading && (
              <Group justify="flex-start">
                <Paper radius="md" p="sm" bg="var(--mantine-color-default-hover)">
                  <Text size="sm" c="dimmed">Бот печатает…</Text>
                </Paper>
              </Group>
            )}
          </Stack>
        </ScrollArea.Autosize>

        <Group gap="xs" mt="md" wrap="wrap">
          {SUGGESTIONS.map(s => (
            <Button key={s} size="compact-sm" variant="light" onClick={() => send(s)} disabled={loading}>
              {s}
            </Button>
          ))}
        </Group>

        <form onSubmit={e => { e.preventDefault(); send() }} style={{ marginTop: 12 }}>
          <Group gap="xs" wrap="nowrap" align="flex-end">
            <TextInput
              value={text}
              onChange={e => setText(e.currentTarget.value)}
              placeholder="Введите вопрос…"
              disabled={loading}
              style={{ flex: 1 }}
              aria-label="Вопрос боту"
            />
            <Button type="submit" leftSection={<IconSend size={16} />} loading={loading}>
              Спросить
            </Button>
          </Group>
        </form>
      </Card>
    </Stack>
  )
}
