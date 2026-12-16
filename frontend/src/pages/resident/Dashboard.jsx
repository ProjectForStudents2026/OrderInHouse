import { Stack, Card, Group, Text, Button, Alert, Loader, Badge, ThemeIcon, Anchor, SimpleGrid } from '@mantine/core'
import {
  IconAlertTriangle, IconTool, IconCreditCard, IconSpeakerphone,
  IconArrowRight, IconPhone, IconMail, IconChevronRight, IconCircleCheck
} from '@tabler/icons-react'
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
      <Card radius="md" padding="xl" className="hero-card" withBorder>
        <Group justify="space-between" wrap="wrap" gap="md" align="center">
          <Stack gap={6}>
            <div className="yd-eyebrow">ЛИЧНЫЙ КАБИНЕТ ЖИЛЬЦА</div>
            <Text fw={700} fz={{ base: 24, sm: 28 }} lh={1.1} className="yd-display">
              Здравствуйте, {user.fio}
            </Text>
            <Text size="sm" c="dimmed">
              Квартира {user.apartment} · {user.houseAddress}
            </Text>
          </Stack>
          {finance && (
            <Badge
              size="lg"
              radius="xl"
              variant="light"
              color={due > 0 ? 'orange' : 'teal'}
              leftSection={due > 0 ? <IconCreditCard size={15} /> : <IconCircleCheck size={15} />}
              style={{ cursor: 'pointer' }}
              onClick={onGoPayments}
            >
              {due > 0 ? `К оплате ${rub(due)}` : 'Взнос оплачен'}
            </Badge>
          )}
        </Group>
      </Card>

      {user.status === 'pending' && (
        <Alert color="yellow" variant="light" radius="lg" icon={<IconAlertTriangle size={18} />}>
          Ваша регистрация ещё не подтверждена управляющей компанией.
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="md">
        <button
          type="button"
          className="yd-action-tile"
          style={{ '--tile-accent': 'var(--mantine-color-red-5)', padding: '16px 18px' }}
          onClick={onGoRequests}
        >
          <ThemeIcon variant="light" color="red" size={44} radius="md">
            <IconTool size={22} stroke={1.8} />
          </ThemeIcon>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text fw={700} size="md" lh={1.25}>Вызвать мастера</Text>
            <Text size="xs" c="dimmed">Аварийная или плановая заявка</Text>
          </div>
          <IconChevronRight size={18} style={{ opacity: 0.45 }} />
        </button>

        <button
          type="button"
          className="yd-action-tile"
          style={{ '--tile-accent': 'var(--mantine-color-teal-5)', padding: '16px 18px' }}
          onClick={onGoPayments}
        >
          <ThemeIcon variant="light" color="teal" size={44} radius="md">
            <IconCreditCard size={22} stroke={1.8} />
          </ThemeIcon>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text fw={700} size="md" lh={1.25}>
              {due > 0 ? `Оплатить ${rub(due)}` : 'Оплата услуг'}
            </Text>
            <Text size="xs" c="dimmed">Квитанция, услуги и баланс дома</Text>
          </div>
          <IconChevronRight size={18} style={{ opacity: 0.45 }} />
        </button>
      </SimpleGrid>

      {hasContact && (
        <Card withBorder radius="md" padding="md">
          <Group justify="space-between" wrap="wrap" gap="sm">
            <Stack gap={2}>
              <Text fw={700}>Для связи с УК</Text>
              <Text size="xs" c="dimmed">
                Вопрос по почте или телефону{contact.fio ? ` · ${contact.fio}` : ''}
              </Text>
            </Stack>
            <Group gap="md" wrap="wrap">
              {contact.phone && (
                <Anchor href={`tel:${String(contact.phone).replace(/[^\d+]/g, '')}`} size="sm" fw={600}>
                  <Group gap={6} wrap="nowrap"><IconPhone size={15} /> {contact.phone}</Group>
                </Anchor>
              )}
              {contact.email && (
                <Anchor href={`mailto:${contact.email}`} size="sm" fw={600}>
                  <Group gap={6} wrap="nowrap"><IconMail size={15} /> {contact.email}</Group>
                </Anchor>
              )}
            </Group>
          </Group>
        </Card>
      )}

      <Card withBorder radius="md" padding="lg">
        <Group justify="space-between" mb="md">
          <Group gap="xs">
            <ThemeIcon variant="light" color="violet" radius="md" size={32}>
              <IconSpeakerphone size={18} />
            </ThemeIcon>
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
              <Card key={a.id} withBorder radius="lg" padding="md">
                <Group gap="xs" mb={4}>
                  <Badge size="xs" variant="light" color="teal">Новость</Badge>
                  <Text fw={700} size="sm">{a.title}</Text>
                </Group>
                <Text size="sm" c="dimmed" lh={1.55}>{a.body}</Text>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    </Stack>
  )
}
