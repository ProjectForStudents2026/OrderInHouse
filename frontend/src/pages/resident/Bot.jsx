import { useEffect, useRef, useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, TextInput, ScrollArea,
  Alert, Paper
} from '@mantine/core'
import { IconSend, IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { botAnswer, BOT_GREETING, BOT_CONFIGURED } from '../../lib/bot.js'

const SUGGESTIONS = [
  'Сколько денег в кассе?',
  'Какие расходы у дома?',
  'Какие планируются работы?',
  'Какая маржа у УК?'
]

/* ИИ-бот «Ясный Дом» (A4, UC-4) */
export default function Bot() {
  const { db, user } = useApp()
  const [messages, setMessages] = useState([{ role: 'bot', text: BOT_GREETING }])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const viewport = useRef(null)

  useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight
  }, [messages, loading])

  function send(question) {
    const q = String(question ?? text).trim()
    if (!q || loading || !BOT_CONFIGURED) return
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setText('')
    setLoading(true)
    /* Небольшая задержка имитирует обработку запроса ботом */
    setTimeout(() => {
      const answer = botAnswer(q, db, user.houseId)
      setMessages(prev => [...prev, { role: 'bot', text: answer }])
      setLoading(false)
    }, 500)
  }

  const disabled = loading || !BOT_CONFIGURED

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>ИИ-бот «Ясный Дом»</Title>
        <Text size="sm" c="dimmed">Задайте вопрос о финансах дома — бот отвечает по данным вашего дома</Text>
      </Stack>

      {!BOT_CONFIGURED && (
        <Alert color="yellow" variant="light" icon={<IconAlertTriangle size={18} />}>
          Бот не настроен: не указан API-ключ. Ответы временно недоступны.
        </Alert>
      )}

      <Card withBorder radius="md" padding="lg">
        <ScrollArea.Autosize mah={380} viewportRef={viewport} type="auto">
          <Stack gap="sm" pr="md">
            {messages.map((m, i) => (
              <Group key={i} justify={m.role === 'user' ? 'flex-end' : 'flex-start'} wrap="nowrap">
                <Paper
                  radius="md"
                  p="sm"
                  maw="80%"
                  bg={m.role === 'user' ? 'var(--mantine-color-teal-6)' : 'var(--mantine-color-gray-1)'}
                  c={m.role === 'user' ? 'white' : undefined}
                >
                  <Text size="sm" style={{ whiteSpace: 'pre-line' }}>{m.text}</Text>
                </Paper>
              </Group>
            ))}
            {loading && (
              <Group justify="flex-start">
                <Paper radius="md" p="sm" bg="var(--mantine-color-gray-1)">
                  <Text size="sm" c="dimmed">Бот печатает…</Text>
                </Paper>
              </Group>
            )}
          </Stack>
        </ScrollArea.Autosize>

        <Group gap="xs" mt="md" wrap="wrap">
          {SUGGESTIONS.map(s => (
            <Button key={s} size="compact-sm" variant="light" onClick={() => send(s)} disabled={disabled}>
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
              disabled={disabled}
              style={{ flex: 1 }}
              aria-label="Вопрос боту"
            />
            <Button type="submit" leftSection={<IconSend size={16} />} loading={loading} disabled={!BOT_CONFIGURED}>
              Спросить
            </Button>
          </Group>
        </form>
      </Card>
    </Stack>
  )
}
