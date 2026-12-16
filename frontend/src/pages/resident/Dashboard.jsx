import { Stack, Card, Group, Text, Button, Alert, Loader, Badge, ThemeIcon, Anchor, SimpleGrid } from '@mantine/core'
import { IconAlertTriangle, IconTool, IconCreditCard, IconSpeakerphone, IconArrowRight, IconPhone, IconMail } from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { rub } from '../../lib/utils.js'
import { useApi } from '../../lib/useApi.js'

export default function Dashboard({ onGoRequests, onGoNews, onGoPayments }) {
  const { user } = useApp()

  const { data: announcements, loading: loadingA } = useApi('/announcements')
  const { data: finance } = useApi('/me/finance')
  const { data: chat } = useApi('/chat')
  const news = (announcements || []).slice(0, 3)
  const due = finance?.amount_due || 0
  const contact = chat?.contact || {}
  const hasContact = contact.phone || contact.email

  return (
    <Stack gap="lg">
      <Card radius="lg" padding="lg" className="hero-card" withBorder>
        <Group justify="space-between" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Text fw={800} fz={26} lh={1.1} style={{ letterSpacing: '-0.02em' }}>
              Здравствуйте, {user.fio}
            </Text>
            <Text size="sm" c="dimmed">
              Квартира {user.apartment} · {user.houseAddress}
            </Text>
          </Stack>
          <ThemeIcon size={54} radius="xl" variant="light" color="teal">
            <IconTool size={28} />
          </ThemeIcon>
        </Group>
      </Card>

      {user.status === 'pending' && (
        <Alert color="yellow" variant="light" icon={<IconAlertTriangle size={18} />}>
          Ваша регистрация ещё не подтверждена управляющей компанией.
        </Alert>
      )}

      {hasContact && (
        <Card withBorder radius="lg" padding="md">
          <Group justify="space-between" wrap="wrap" gap="sm">
            <Stack gap={2}>
              <Text fw={700}>Для связи с УК</Text>
              <Text size="xs" c="dimmed">
                Вопрос по почте или телефону{contact.fio ? ` · ${contact.fio}` : ''}
              </Text>
            </Stack>
            <Group gap="md" wrap="wrap">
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
          </Group>
        </Card>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="md">
        <Button
          color="red"
          size="md"
          leftSection={<IconTool size={20} />}
          onClick={onGoRequests}
          styles={{ label: { whiteSpace: 'normal', textAlign: 'center' } }}
        >
          Вызвать мастера
        </Button>
        <Button
          size="md"
          variant={due > 0 ? 'gradient' : 'light'}
          gradient={{ from: 'teal', to: 'cyan', deg: 135 }}
          leftSection={<IconCreditCard size={20} />}
          onClick={onGoPayments}
          styles={{ label: { whiteSpace: 'normal', textAlign: 'center' } }}
        >
          {due > 0 ? `Оплатить ${rub(due)}` : 'Оплата услуг'}
        </Button>
      </SimpleGrid>

      <Card withBorder radius="lg" padding="lg">
        <Group justify="space-between" mb="md">
          <Group gap="xs">
            <ThemeIcon variant="light" color="grape" radius="md" size={30}><IconSpeakerphone size={18} /></ThemeIcon>
            <Text fw={700}>Объявления</Text>
          </Group>
          <Button
            size="compact-sm"
            variant="subtle"
            rightSection={<IconArrowRight size={15} />}
            onClick={onGoNews}
          >
            Все новости
          </Button>
        </Group>
        {loadingA ? (
          <Group justify="center" py="md"><Loader size="sm" /></Group>
        ) : news.length === 0 ? (
          <Text c="dimmed" size="sm">Пока нет объявлений</Text>
        ) : (
          <Stack gap="sm">
            {news.map(a => (
              <Card key={a.id} withBorder radius="md" padding="md">
                <Group gap="xs" mb={4}>
                  <Badge size="xs" variant="light" color="teal">Новость</Badge>
                  <Text fw={600}>{a.title}</Text>
                </Group>
                <Text size="sm">{a.body}</Text>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
