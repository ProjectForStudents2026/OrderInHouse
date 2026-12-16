import { useEffect, useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Badge, Button, SegmentedControl,
  Modal, ThemeIcon, Center, Loader, Alert, Box, ActionIcon, CloseButton,
  Pagination, TextInput
} from '@mantine/core'
import {
  IconCheck, IconX, IconReceipt2, IconPhotoOff, IconAlertTriangle,
  IconTrash, IconLock, IconChevronLeft, IconChevronRight, IconDownload, IconSearch
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { formatDate, residentColor, residentStatusLabel } from '../../lib/utils.js'
import { api, fileUrl } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'

const STATUS_MESSAGES = {
  approved: ['Жилец одобрен', 'ok'],
  rejected: ['Регистрация отклонена', 'err'],
  blocked: ['Жилец заблокирован', 'err']
}

const RESIDENTS_PER_PAGE = 10

export default function Residents() {
  const { toast, activeHouseId, activeHouse } = useApp()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [docsOf, setDocsOf] = useState(null)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [confirmOf, setConfirmOf] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, loading, error, reload } = useApi(
    `/admin/residents?house_id=${activeHouseId}`,
    !!activeHouseId
  )

  useEffect(() => {
    setPage(1)
  }, [filter, search, activeHouseId])

  const all = [...(data || [])].sort(
    (a, b) => a.apartment_number.localeCompare(b.apartment_number, undefined, { numeric: true })
  )
  const byStatus = filter === 'all' ? all : all.filter(r => r.status === filter)
  const q = search.trim().toLowerCase()
  const rows = q
    ? byStatus.filter(r =>
        String(r.fio || '').toLowerCase().includes(q) ||
        String(r.apartment_number || '').toLowerCase().includes(q)
      )
    : byStatus

  const totalPages = Math.max(1, Math.ceil(rows.length / RESIDENTS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pagedRows = rows.slice((safePage - 1) * RESIDENTS_PER_PAGE, safePage * RESIDENTS_PER_PAGE)

  const photos = docsOf?.photos || []
  const current = photos[photoIndex]

  async function setStatus(id, status) {
    try {
      await api.patch(`/admin/residents/${id}`, { status })
      const [msg, tone] = STATUS_MESSAGES[status] || ['Статус обновлён', 'ok']
      toast(msg, tone)
      reload()
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  async function removeResident(id) {
    setBusy(true)
    try {
      await api.delete(`/admin/residents/${id}`)
      toast('Жилец удалён', 'ok')
      setConfirmOf(null)
      reload()
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setBusy(false)
    }
  }

  function openDocs(r) {
    setPhotoIndex(0)
    setDocsOf(r)
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Жильцы</Title>
        <Text size="sm" c="dimmed">{activeHouse?.address} · одобрение, блокировка и удаление регистраций</Text>
      </Stack>

      <Group justify="space-between" wrap="wrap" gap="sm" align="center">
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', maxWidth: '100%' }}>
          <SegmentedControl
            value={filter}
            onChange={setFilter}
            data={[
              { value: 'all', label: 'Все' },
              { value: 'pending', label: 'На проверке' },
              { value: 'approved', label: 'Одобрены' },
              { value: 'rejected', label: 'Отклонены' },
              { value: 'blocked', label: 'Заблокированы' }
            ]}
          />
        </div>
        <TextInput
          placeholder="Поиск по ФИО или кв."
          leftSection={<IconSearch size={15} />}
          value={search}
          onChange={e => setSearch(e.currentTarget.value)}
          w={{ base: '100%', sm: 240 }}
        />
      </Group>

      {loading ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : error ? (
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>{error}</Alert>
      ) : rows.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Text c="dimmed" ta="center">Нет жильцов в этой категории</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          {pagedRows.map(r => (
            <Card key={r.id} withBorder radius="md" padding="md">
              <Group justify="space-between" wrap="nowrap" align="flex-start" gap="sm">
                <Stack gap={4} style={{ minWidth: 0 }}>
                  <Text fw={700} style={{ overflowWrap: 'anywhere' }}>{r.fio}</Text>
                  <Text size="sm" c="dimmed">
                    Кв. {r.apartment_number} · {formatDate(r.created_at)}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {r.house_address || activeHouse?.address}
                    {r.entrance && r.entrance !== '-' ? `, подъезд ${r.entrance}` : ''}
                    {r.floor && r.floor !== '-' ? `, этаж ${r.floor}` : ''}
                  </Text>
                </Stack>
                <Badge color={residentColor(r.status)} style={{ flexShrink: 0 }}>{residentStatusLabel(r.status)}</Badge>
              </Group>

              <Group justify="space-between" mt="md" gap="xs" wrap="wrap">
                <Button
                  size="sm"
                  variant="subtle"
                  color="gray"
                  leftSection={<IconReceipt2 size={16} />}
                  onClick={() => openDocs(r)}
                >
                  Документы{r.photos?.length ? ` (${r.photos.length})` : ''}
                </Button>

                <Group gap="xs" wrap="wrap">
                  {r.status !== 'approved' && (
                    <Button size="sm" leftSection={<IconCheck size={16} />} onClick={() => setStatus(r.id, 'approved')}>
                      Одобрить
                    </Button>
                  )}
                  {r.status !== 'blocked' && (
                    <Button
                      size="sm"
                      color="orange"
                      variant="light"
                      leftSection={<IconLock size={16} />}
                      onClick={() => setStatus(r.id, 'blocked')}
                    >
                      Заблокировать
                    </Button>
                  )}
                  {r.status === 'pending' && (
                    <Button size="sm" color="red" variant="light" leftSection={<IconX size={16} />} onClick={() => setStatus(r.id, 'rejected')}>
                      Отклонить
                    </Button>
                  )}
                  <Button
                    size="sm"
                    color="red"
                    variant="subtle"
                    leftSection={<IconTrash size={16} />}
                    onClick={() => setConfirmOf(r)}
                  >
                    Удалить
                  </Button>
                </Group>
              </Group>
            </Card>
          ))}

          {totalPages > 1 && (
            <Group justify="space-between" align="center" wrap="wrap" gap="sm" pt="xs">
              <Text size="xs" c="dimmed">
                Показано {(safePage - 1) * RESIDENTS_PER_PAGE + 1}–{Math.min(safePage * RESIDENTS_PER_PAGE, rows.length)} из {rows.length}
              </Text>
              <Pagination total={totalPages} value={safePage} onChange={setPage} size="sm" />
            </Group>
          )}
        </Stack>
      )}

      <Modal
        opened={docsOf !== null}
        onClose={() => setDocsOf(null)}
        fullScreen
        padding={0}
        withCloseButton={false}
        styles={{ body: { padding: 0, height: '100%' } }}
      >
        <Box
          style={{
            height: '100vh',
            background: 'rgba(10, 12, 16, 0.97)',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <Group justify="space-between" p="md" wrap="nowrap">
            <Stack gap={0}>
              <Text fw={700} c="white">
                {docsOf ? `Кв. ${docsOf.apartment_number} · ${docsOf.fio}` : 'Документы'}
              </Text>
              <Text size="xs" style={{ color: 'rgba(255,255,255,0.6)' }}>
                Подтверждающие документы
              </Text>
            </Stack>
            <Group gap="xs" wrap="nowrap">
              {photos.length > 0 && (
                <Text size="sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  {photoIndex + 1} / {photos.length}
                </Text>
              )}
              {current && (
                <ActionIcon
                  component="a"
                  href={fileUrl(current.url)}
                  target="_blank"
                  rel="noreferrer"
                  variant="subtle"
                  color="gray"
                  size="lg"
                  aria-label="Открыть оригинал"
                >
                  <IconDownload size={20} />
                </ActionIcon>
              )}
              <CloseButton variant="transparent" size="lg" c="white" onClick={() => setDocsOf(null)} />
            </Group>
          </Group>

          {photos.length === 0 ? (
            <Center style={{ flex: 1 }}>
              <Stack align="center" gap="xs">
                <ThemeIcon size={54} radius="xl" variant="light" color="gray"><IconPhotoOff size={28} /></ThemeIcon>
                <Text size="sm" c="dimmed">Подтверждающие документы не приложены</Text>
              </Stack>
            </Center>
          ) : (
            <>
              <Box
                style={{
                  flex: 1,
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  padding: '0 56px'
                }}
              >
                {photoIndex > 0 && (
                  <ActionIcon
                    onClick={() => setPhotoIndex(i => i - 1)}
                    size={48}
                    radius="xl"
                    variant="default"
                    style={{ position: 'absolute', left: 12, zIndex: 2 }}
                    aria-label="Предыдущий документ"
                  >
                    <IconChevronLeft size={26} />
                  </ActionIcon>
                )}
                <img
                  src={fileUrl(current.url)}
                  alt="Документ"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    borderRadius: 10,
                    boxShadow: '0 16px 60px rgba(0, 0, 0, 0.7)'
                  }}
                />
                {photoIndex < photos.length - 1 && (
                  <ActionIcon
                    onClick={() => setPhotoIndex(i => i + 1)}
                    size={48}
                    radius="xl"
                    variant="default"
                    style={{ position: 'absolute', right: 12, zIndex: 2 }}
                    aria-label="Следующий документ"
                  >
                    <IconChevronRight size={26} />
                  </ActionIcon>
                )}
              </Box>

              {photos.length > 1 && (
                <Group justify="center" gap="xs" p="md" style={{ flexWrap: 'wrap' }}>
                  {photos.map((p, i) => (
                    <Box
                      key={p.id}
                      onClick={() => setPhotoIndex(i)}
                      style={{
                        cursor: 'pointer',
                        border: i === photoIndex ? '2px solid var(--mantine-color-blue-5)' : '2px solid transparent',
                        borderRadius: 8,
                        overflow: 'hidden',
                        opacity: i === photoIndex ? 1 : 0.55,
                        transition: 'opacity 150ms ease'
                      }}
                    >
                      <img
                        src={fileUrl(p.url)}
                        alt=""
                        style={{ width: 68, height: 68, objectFit: 'cover', display: 'block' }}
                      />
                    </Box>
                  ))}
                </Group>
              )}
            </>
          )}
        </Box>
      </Modal>

      <Modal
        opened={confirmOf !== null}
        onClose={() => setConfirmOf(null)}
        title="Удалить жильца?"
        centered
        size="sm"
      >
        <Stack gap="md">
          <Text size="sm">
            Жилец <b>{confirmOf?.fio}</b> (кв. {confirmOf?.apartment_number}) будет удалён без возможности восстановления.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmOf(null)}>Отмена</Button>
            <Button
              color="red"
              leftSection={<IconTrash size={16} />}
              loading={busy}
              onClick={() => removeResident(confirmOf.id)}
            >
              Удалить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
