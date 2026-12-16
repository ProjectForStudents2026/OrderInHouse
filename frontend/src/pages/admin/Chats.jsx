import { useEffect, useRef, useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Button, TextInput, ScrollArea, Paper,
  Badge, Loader, Modal, Select, ActionIcon, UnstyledButton, Center, Pagination
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import {
  IconSend, IconLock, IconLockOpen, IconPlus, IconMessage2, IconArrowLeft, IconTrash, IconSearch
} from '@tabler/icons-react'
import { api } from '../../lib/api.js'
import { useApp } from '../../context/AppContext.jsx'
import { timeAgo } from '../../lib/utils.js'

const DIALOGS_PER_PAGE = 8

export default function Chats() {
  const { activeHouseId, toast } = useApp()
  const isMobile = useMediaQuery('(max-width: 48em)')
  const [threads, setThreads] = useState([])
  const [threadsLoading, setThreadsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [chat, setChat] = useState(null)
  const [chatLoading, setChatLoading] = useState(false)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [busy, setBusy] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)
  const [residents, setResidents] = useState([])
  const [targetUser, setTargetUser] = useState(null)
  const [composeText, setComposeText] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const viewport = useRef(null)

  async function loadThreads(silent = false) {
    if (!activeHouseId) return
    if (!silent) setThreadsLoading(true)
    try {
      setThreads(await api.get(`/admin/chats?house_id=${activeHouseId}`))
    } catch (err) {
      if (!silent) toast(err.message, 'err')
    } finally {
      if (!silent) setThreadsLoading(false)
    }
  }

  async function loadChat(id, silent = false) {
    if (!id) return
    if (!silent) setChatLoading(true)
    try {
      setChat(await api.get(`/admin/chats/${id}`))
    } catch (err) {
      if (!silent) toast(err.message, 'err')
    } finally {
      if (!silent) setChatLoading(false)
    }
  }

  useEffect(() => {
    setSelected(null)
    setChat(null)
    setPage(1)
    setSearch('')
    loadThreads()
  }, [activeHouseId])

  useEffect(() => {
    if (selected) loadChat(selected)
  }, [selected])

  useEffect(() => {
    const timer = setInterval(() => {
      loadThreads(true)
      if (selected) loadChat(selected, true)
    }, 10000)
    return () => clearInterval(timer)
  }, [selected, activeHouseId])

  useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight
  }, [chat?.messages?.length])

  async function send() {
    const message = text.trim()
    if (!message || sending || !chat) return
    setSending(true)
    try {
      setChat(await api.post('/admin/chats/messages', { user_id: chat.user_id, text: message }))
      setText('')
      loadThreads(true)
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSending(false)
    }
  }

  async function toggle(action, message) {
    setBusy(true)
    try {
      setChat(await api.post(`/admin/chats/${chat.thread_id}/${action}`))
      toast(message)
      loadThreads(true)
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setBusy(false)
    }
  }

  async function deleteHistory() {
    setBusy(true)
    try {
      await api.delete(`/admin/chats/${chat.thread_id}`)
      toast('История чата удалена')
      setConfirmDelete(false)
      setChat(null)
      setSelected(null)
      await loadThreads()
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setBusy(false)
    }
  }

  async function openCompose() {
    setComposeOpen(true)
    setTargetUser(null)
    setComposeText('')
    try {
      setResidents(await api.get(`/admin/residents?house_id=${activeHouseId}&status=approved`))
    } catch {
      setResidents([])
    }
  }

  async function sendToResident() {
    if (!targetUser || !composeText.trim()) return
    setSending(true)
    try {
      const res = await api.post('/admin/chats/messages', {
        user_id: Number(targetUser),
        text: composeText.trim()
      })
      toast('Сообщение отправлено')
      setComposeOpen(false)
      await loadThreads()
      setSelected(res.thread_id)
      setChat(res)
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSending(false)
    }
  }

  const residentOptions = (residents || []).map(r => ({
    value: String(r.id),
    label: `кв. ${r.apartment_number || '—'} — ${r.fio}`
  }))

  const query = search.trim().toLowerCase()
  const filteredThreads = query
    ? threads.filter(t =>
        String(t.fio || '').toLowerCase().includes(query) ||
        String(t.apartment_number || '').toLowerCase().includes(query)
      )
    : threads

  const totalPages = Math.max(1, Math.ceil(filteredThreads.length / DIALOGS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const visibleThreads = filteredThreads.slice(
    (safePage - 1) * DIALOGS_PER_PAGE,
    safePage * DIALOGS_PER_PAGE
  )

  const list = (
    <Card
      withBorder
      radius="md"
      padding="md"
      style={isMobile ? { width: '100%', minWidth: 0 } : { width: 340, flexShrink: 0, minWidth: 0 }}
    >
      <Group justify="space-between" mb="sm" wrap="nowrap" gap="xs">
        <Group gap={6} wrap="nowrap">
          <Text fw={700}>Диалоги</Text>
          {threads.length > 0 && (
            <Badge size="xs" variant="light" color="gray">{threads.length}</Badge>
          )}
        </Group>
        <Button size="xs" variant="light" leftSection={<IconPlus size={15} />} onClick={openCompose}>
          Написать
        </Button>
      </Group>

      {threads.length > 4 && (
        <TextInput
          size="xs"
          mb="sm"
          placeholder="Поиск по ФИО или квартире…"
          leftSection={<IconSearch size={14} />}
          value={search}
          onChange={e => { setSearch(e.currentTarget.value); setPage(1) }}
        />
      )}

      {threadsLoading ? (
        <Group justify="center" py="xl"><Loader size="sm" /></Group>
      ) : filteredThreads.length === 0 ? (
        <Text size="sm" c="dimmed" ta="center" py="lg">
          {query ? 'Ничего не найдено' : 'Диалогов пока нет'}
        </Text>
      ) : (
        <Stack gap="xs">
          {visibleThreads.map(t => (
            <UnstyledButton
              key={t.thread_id}
              onClick={() => setSelected(t.thread_id)}
              style={{ width: '100%', display: 'block', minWidth: 0 }}
            >
              <Paper
                withBorder
                radius="sm"
                p="sm"
                bg={selected === t.thread_id ? 'var(--mantine-color-teal-light)' : undefined}
                style={{ overflow: 'hidden' }}
              >
                <Group justify="space-between" wrap="nowrap" gap="xs" style={{ minWidth: 0 }}>
                  <Text fw={600} size="sm" truncate style={{ flex: 1, minWidth: 0 }}>
                    кв. {t.apartment_number || '—'} · {t.fio}
                  </Text>
                  {t.unread > 0 && <Badge size="sm" circle color="red" style={{ flexShrink: 0 }}>{t.unread}</Badge>}
                </Group>
                <Text size="xs" c="dimmed" truncate mt={3} style={{ overflowWrap: 'anywhere' }}>
                  {t.last_message || '—'}
                </Text>
                <Group justify="space-between" mt={6} wrap="nowrap">
                  <Text size="xs" c="dimmed">{timeAgo(t.last_at)}</Text>
                  {t.status === 'closed' && <Badge size="xs" color="gray" variant="light">Закрыт</Badge>}
                </Group>
              </Paper>
            </UnstyledButton>
          ))}

          {totalPages > 1 && (
            <Group justify="center" pt="xs">
              <Pagination
                size="sm"
                total={totalPages}
                value={safePage}
                onChange={setPage}
              />
            </Group>
          )}
        </Stack>
      )}
    </Card>
  )

  const detail = (
    <Card
      withBorder
      radius="md"
      padding={{ base: 'sm', sm: 'lg' }}
      style={isMobile ? { width: '100%', minWidth: 0 } : { flex: 1, minWidth: 0 }}
    >
      {!chat ? (
        <Center py="xl">
          <Stack align="center" gap="xs">
            <IconMessage2 size={32} color="var(--mantine-color-gray-5)" />
            <Text size="sm" c="dimmed">Выберите диалог или напишите жильцу</Text>
          </Stack>
        </Center>
      ) : chatLoading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : (
        <>
          <Paper radius="sm" p="sm" mb="md" withBorder bg="var(--mantine-color-default-hover)">
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Group gap="xs" wrap="nowrap" style={{ minWidth: 0, flex: isMobile ? 1 : undefined }}>
                {isMobile && (
                  <ActionIcon variant="subtle" color="gray" onClick={() => setSelected(null)} aria-label="К списку">
                    <IconArrowLeft size={18} />
                  </ActionIcon>
                )}
                <Stack gap={2} style={{ minWidth: 0 }}>
                  <Text fw={700} style={{ overflowWrap: 'anywhere' }}>кв. {chat.apartment_number || '—'} · {chat.fio}</Text>
                  <Badge
                    size="sm"
                    variant="light"
                    color={chat.status === 'closed' ? 'gray' : 'teal'}
                    leftSection={chat.status === 'closed' ? <IconLock size={11} /> : <IconLockOpen size={11} />}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {chat.status === 'closed' ? 'Чат закрыт' : 'Чат открыт'}
                  </Badge>
                </Stack>
              </Group>
              <Group
                gap="xs"
                wrap="wrap"
                style={isMobile ? { width: '100%' } : undefined}
              >
                {chat.status === 'closed' ? (
                  <Button
                    size="xs"
                    variant="light"
                    color="teal"
                    leftSection={<IconLockOpen size={15} />}
                    loading={busy}
                    onClick={() => toggle('reopen', 'Чат открыт')}
                  >
                    Открыть чат
                  </Button>
                ) : (
                  <Button
                    size="xs"
                    variant="light"
                    color="gray"
                    leftSection={<IconLock size={15} />}
                    loading={busy}
                    onClick={() => toggle('close', 'Чат закрыт')}
                  >
                    Закрыть чат
                  </Button>
                )}
                <Button
                  size="xs"
                  variant="light"
                  color="red"
                  leftSection={<IconTrash size={15} />}
                  onClick={() => setConfirmDelete(true)}
                >
                  Удалить историю
                </Button>
              </Group>
            </Group>
          </Paper>

          <ScrollArea.Autosize mah={420} viewportRef={viewport} type="auto">
            <Stack gap="sm" pr="sm">
              {chat.messages.map(m => (
                <Group key={m.id} justify={m.sender === 'admin' ? 'flex-end' : 'flex-start'} wrap="nowrap">
                  <Paper
                    radius="sm"
                    p="sm"
                    maw="80%"
                    bg={m.sender === 'admin' ? 'var(--mantine-color-teal-7)' : 'var(--mantine-color-default-hover)'}
                    c={m.sender === 'admin' ? 'white' : undefined}
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    <Text size="xs" c={m.sender === 'admin' ? 'teal.1' : 'dimmed'} mb={2}>
                      {m.sender_name || (m.sender === 'admin' ? 'УК' : 'Жилец')} · {timeAgo(m.created_at)}
                    </Text>
                    <Text size="sm" style={{ whiteSpace: 'pre-line' }}>{m.text}</Text>
                  </Paper>
                </Group>
              ))}
            </Stack>
          </ScrollArea.Autosize>

          <form onSubmit={e => { e.preventDefault(); send() }} style={{ marginTop: 12 }}>
            <Group gap="xs" wrap="nowrap" align="flex-end">
              <TextInput
                value={text}
                onChange={e => setText(e.currentTarget.value)}
                placeholder="Сообщение жильцу…"
                disabled={sending}
                style={{ flex: 1, minWidth: 0 }}
                aria-label="Сообщение жильцу"
              />
              <Button type="submit" leftSection={<IconSend size={16} />} loading={sending}>Отправить</Button>
            </Group>
          </form>
        </>
      )}
    </Card>
  )

  return (
    <Stack gap="lg">
      <Title order={2}>Чат</Title>

      {isMobile ? (
        selected ? detail : list
      ) : (
        <Group align="flex-start" gap="md" wrap="nowrap" style={{ alignItems: 'stretch', width: '100%' }}>
          {list}
          {detail}
        </Group>
      )}

      <Modal opened={composeOpen} onClose={() => setComposeOpen(false)} title="Написать жильцу" centered>
        <Stack gap="md">
          <Select
            label="Жилец"
            placeholder="Выберите жильца"
            data={residentOptions}
            value={targetUser}
            onChange={setTargetUser}
            searchable
            nothingFoundMessage="Одобренные жильцы не найдены"
          />
          <TextInput
            label="Сообщение"
            placeholder="Текст сообщения…"
            value={composeText}
            onChange={e => setComposeText(e.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setComposeOpen(false)}>Отмена</Button>
            <Button
              leftSection={<IconSend size={16} />}
              loading={sending}
              disabled={!targetUser || !composeText.trim()}
              onClick={sendToResident}
            >
              Отправить
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Удалить историю чата?"
        centered
        size="sm"
      >
        <Stack gap="md">
          <Text size="sm">
            Вся переписка с жильцом будет удалена без возможности восстановления.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmDelete(false)}>Отмена</Button>
            <Button color="red" leftSection={<IconTrash size={16} />} loading={busy} onClick={deleteHistory}>
              Удалить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
