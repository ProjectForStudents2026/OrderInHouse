import { useEffect, useRef, useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, TextInput, ScrollArea,
  Paper, Badge, Loader, Alert, Anchor, ThemeIcon
} from '@mantine/core'
import {
  IconSend, IconAlertTriangle, IconPhone, IconMail, IconMessage2, IconInfoCircle
} from '@tabler/icons-react'
import { api } from '../../lib/api.js'
import { useApp } from '../../context/AppContext.jsx'
import { timeAgo } from '../../lib/utils.js'

export default function Chat() {
  const { toast } = useApp()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const viewport = useRef(null)

  async function load(silent = false) {
    if (!silent) setLoading(true)
    try {
      const res = await api.get('/chat')
      setData(res)
      setError('')
    } catch (err) {
      if (!silent) setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const timer = setInterval(() => load(true), 10000)
    return () => clearInterval(timer)
  }, [])

  const messages = data?.messages || []
  const status = data?.status || 'none'
  const contact = data?.contact || {}
  const closed = status === 'closed'
  const notStarted = status === 'none'
  const canWrite = !closed && !notStarted

  useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight
  }, [messages.length, loading])

  async function send(e) {
    e?.preventDefault()
    const message = text.trim()
    if (!message || sending || !canWrite) return
    setSending(true)
    try {
      setData(await api.post('/chat/messages', { text: message }))
      setText('')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSending(false)
    }
  }

  const hasContact = contact.phone || contact.email

  return (
    <Stack gap="lg">
      <Group gap="xs">
        <Title order={2}>Чат</Title>
        {!notStarted && (
          <Badge color={closed ? 'gray' : 'teal'} variant="light">
            {closed ? 'Закрыт' : 'Открыт'}
          </Badge>
        )}
      </Group>

      <Card withBorder radius="md" padding="md">
        <Group gap="xs" mb={hasContact ? 'sm' : 0}>
          <ThemeIcon variant="light" color="teal" radius="md" size={30}>
            <IconMessage2 size={18} />
          </ThemeIcon>
          <Text fw={700}>Для связи</Text>
        </Group>
        {hasContact ? (
          <Stack gap={4}>
            {contact.fio && <Text size="sm">Представитель УК: {contact.fio}</Text>}
            <Group gap="lg" wrap="wrap">
              {contact.phone && (
                <Anchor href={`tel:${String(contact.phone).replace(/[^\d+]/g, '')}`} size="sm">
                  <Group gap={6} wrap="nowrap"><IconPhone size={16} /> {contact.phone}</Group>
                </Anchor>
              )}
              {contact.email && (
                <Anchor href={`mailto:${contact.email}`} size="sm">
                  <Group gap={6} wrap="nowrap"><IconMail size={16} /> {contact.email}</Group>
                </Anchor>
              )}
            </Group>
            <Text size="xs" c="dimmed">
              Позвоните или напишите на почту, если вопрос не требует переписки в чате.
            </Text>
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">Контакты УК пока не заполнены.</Text>
        )}
      </Card>

      <Card withBorder radius="md" padding="lg">
        {loading ? (
          <Group justify="center" py="xl"><Loader /></Group>
        ) : error ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
        ) : (
          <>
            <ScrollArea.Autosize mah={380} viewportRef={viewport} type="auto">
              {messages.length === 0 ? (
                <Alert color="gray" variant="light" icon={<IconInfoCircle size={16} />}>
                  Переписку начинает управляющая компания. Дождитесь сообщения от УК — после этого вы сможете ответить.
                </Alert>
              ) : (
                <Stack gap="sm" pr="md">
                  {messages.map(m => (
                    <Group key={m.id} justify={m.sender === 'resident' ? 'flex-end' : 'flex-start'} wrap="nowrap">
                      <Paper
                        radius="md"
                        p="sm"
                        maw="80%"
                        bg={m.sender === 'resident' ? 'var(--mantine-color-teal-6)' : 'var(--mantine-color-default-hover)'}
                        c={m.sender === 'resident' ? 'white' : undefined}
                      >
                        <Text size="xs" c={m.sender === 'resident' ? 'teal.1' : 'dimmed'} mb={2}>
                          {m.sender_name || (m.sender === 'resident' ? 'Вы' : 'УК')} · {timeAgo(m.created_at)}
                        </Text>
                        <Text size="sm" style={{ whiteSpace: 'pre-line' }}>{m.text}</Text>
                      </Paper>
                    </Group>
                  ))}
                </Stack>
              )}
            </ScrollArea.Autosize>

            {closed && (
              <Alert color="gray" variant="light" mt="md" icon={<IconInfoCircle size={16} />}>
                Чат закрыт управляющей компанией.
              </Alert>
            )}

            <form onSubmit={send} style={{ marginTop: 12 }}>
              <Group gap="xs" wrap="nowrap" align="flex-end">
                <TextInput
                  value={text}
                  onChange={e => setText(e.currentTarget.value)}
                  placeholder={closed ? 'Чат закрыт' : notStarted ? 'Дождитесь сообщения от УК' : 'Напишите сообщение…'}
                  disabled={!canWrite || sending}
                  style={{ flex: 1 }}
                  aria-label="Сообщение управляющей компании"
                />
                <Button
                  type="submit"
                  leftSection={<IconSend size={16} />}
                  loading={sending}
                  disabled={!canWrite}
                >
                  Отправить
                </Button>
              </Group>
            </form>
          </>
        )}
      </Card>
    </Stack>
  )
}
