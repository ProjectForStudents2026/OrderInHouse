import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, Badge, Button, SegmentedControl,
  Modal, ThemeIcon, Box, Center
} from '@mantine/core'
import { IconCheck, IconX, IconReceipt2, IconPhotoOff } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { getHouse } from '../../lib/db.js'
import { formatDate, residentColor, residentStatusLabel } from '../../lib/utils.js'

/* Управление жильцами текущего дома (A6) */
export default function Residents() {
  const { db, update, toast, activeHouseId } = useApp()
  const [filter, setFilter] = useState('all')
  const [receiptOf, setReceiptOf] = useState(null)

  const house = getHouse(db, activeHouseId)

  const all = db.residents
    .filter(r => r.houseId === activeHouseId)
    .sort((a, b) => a.apartment.localeCompare(b.apartment, undefined, { numeric: true }))

  const rows = filter === 'all' ? all : all.filter(r => r.status === filter)

  function setStatus(id, status) {
    update(d => {
      const r = d.residents.find(x => x.id === id)
      if (r) r.status = status
    })
    toast(status === 'approved' ? 'Жилец одобрен' : 'Регистрация отклонена', status === 'approved' ? 'ok' : 'err')
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Жильцы · {house?.address}</Title>
        <Text size="sm" c="dimmed">Просмотр, одобрение и отклонение регистраций</Text>
      </Stack>

      <SegmentedControl
        value={filter}
        onChange={setFilter}
        data={[
          { value: 'all', label: 'Все' },
          { value: 'pending', label: 'На проверке' },
          { value: 'approved', label: 'Одобрены' },
          { value: 'rejected', label: 'Отклонены' }
        ]}
      />

      {rows.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Text c="dimmed" ta="center">Нет жильцов в этой категории</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          {rows.map(r => (
            <Card key={r.id} withBorder radius="md" padding="md">
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <Stack gap={4}>
                  <Text fw={700}>{r.fio}</Text>
                  <Text size="sm" c="dimmed">
                    Кв. {r.apartment} · {formatDate(r.createdAt)}
                  </Text>
                </Stack>
                <Badge color={residentColor(r.status)}>{residentStatusLabel(r.status)}</Badge>
              </Group>

              <Group justify="space-between" mt="md" gap="xs">
                <Button
                  size="sm"
                  variant="subtle"
                  color="gray"
                  leftSection={<IconReceipt2 size={16} />}
                  onClick={() => setReceiptOf(r)}
                >
                  Квитанция
                </Button>

                <Group gap="xs">
                  {r.status !== 'approved' && (
                    <Button size="sm" leftSection={<IconCheck size={16} />} onClick={() => setStatus(r.id, 'approved')}>
                      Одобрить
                    </Button>
                  )}
                  {r.status !== 'rejected' && (
                    <Button size="sm" color="red" variant="light" leftSection={<IconX size={16} />} onClick={() => setStatus(r.id, 'rejected')}>
                      Отклонить
                    </Button>
                  )}
                </Group>
              </Group>
            </Card>
          ))}
        </Stack>
      )}

      {/* Окно «Фото квитанции» */}
      <Modal
        opened={receiptOf !== null}
        onClose={() => setReceiptOf(null)}
        title={receiptOf ? `Квитанция · Кв. ${receiptOf.apartment}` : 'Квитанция'}
        centered
        size="md"
      >
        {receiptOf?.receipt ? (
          <Center>
            <Box
              w="100%"
              h={220}
              style={{
                border: '1px dashed var(--mantine-color-gray-4)',
                borderRadius: 12,
                background: 'var(--mantine-color-gray-0)',
                display: 'grid',
                placeItems: 'center'
              }}
            >
              <Stack align="center" gap="xs">
                <ThemeIcon size={44} radius="xl" variant="light"><IconReceipt2 size={24} /></ThemeIcon>
                <Text size="sm" c="dimmed">Изображение квитанции (демо-превью)</Text>
              </Stack>
            </Box>
          </Center>
        ) : (
          <Center py="lg">
            <Stack align="center" gap="xs">
              <ThemeIcon size={44} radius="xl" variant="light" color="gray"><IconPhotoOff size={24} /></ThemeIcon>
              <Text size="sm" c="dimmed">Квитанция не приложена</Text>
            </Stack>
          </Center>
        )}
      </Modal>
    </Stack>
  )
}
