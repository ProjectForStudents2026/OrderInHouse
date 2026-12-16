import { Card, Stack, Title, Text, Button, ThemeIcon, SimpleGrid, Box } from '@mantine/core'
import { IconUser, IconBuildingSkyscraper } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'
import fonUrl from '../assets/fon.png'

export default function Landing() {
  const { setView } = useApp()

  return (
    <PublicLayout size="lg">
      <Stack gap="lg">
        <Card withBorder radius="lg" padding="xl" className="hero-card" style={{ overflow: 'hidden' }}>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" style={{ alignItems: 'center' }}>
            <Stack gap="xs">
              <Title order={1} fw={800} fz={{ base: 30, sm: 38 }} lh={1.1} style={{ letterSpacing: '-0.025em' }}>
                Ясный Дом
              </Title>
              <Text c="dimmed" size="md" lh={1.55}>
                Прозрачное управление многоквартирным домом: баланс и расшифровка расходов,
                заявки с контролем статуса, объявления и ИИ-помощник по данным вашего дома.
              </Text>
            </Stack>
            <Box>
              <img
                src={fonUrl}
                alt=""
                aria-hidden
                style={{
                  display: 'block',
                  width: '100%',
                  maxWidth: 300,
                  height: 'auto',
                  marginInline: 'auto',
                  filter: 'drop-shadow(0 18px 28px rgba(13, 148, 136, 0.16))',
                }}
              />
            </Box>
          </SimpleGrid>
        </Card>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
          <Card withBorder radius="lg" padding="xl" h="100%" className="yd-card-lift" style={{ '--card-accent': 'var(--mantine-color-teal-5)' }}>
            <Stack align="center" gap="sm" h="100%">
              <ThemeIcon size={54} radius="lg" variant="light" color="teal"><IconUser size={26} /></ThemeIcon>
              <Title order={3}>Жильцам</Title>
              <Text c="dimmed" ta="center" size="sm" style={{ flex: 1 }}>
                Личный кабинет: аварийные и плановые заявки, финансы дома,
                квитанции, объявления и оплата взноса.
              </Text>
              <Button
                fullWidth
                variant="gradient"
                gradient={{ from: 'teal', to: 'cyan', deg: 135 }}
                onClick={() => setView('register')}
              >
                Зарегистрироваться
              </Button>
              <Button fullWidth variant="default" onClick={() => setView('login')}>Войти</Button>
            </Stack>
          </Card>

          <Card withBorder radius="lg" padding="xl" h="100%" className="yd-card-lift" style={{ '--card-accent': 'var(--mantine-color-violet-5)' }}>
            <Stack align="center" gap="sm" h="100%">
              <ThemeIcon size={54} radius="lg" variant="light" color="violet">
                <IconBuildingSkyscraper size={26} />
              </ThemeIcon>
              <Title order={3}>Управляющей компании</Title>
              <Text c="dimmed" ta="center" size="sm" style={{ flex: 1 }}>
                Панель управления домами: жильцы, платежи, контроль баланса,
                заявки, работы, отчёты и объявления.
              </Text>
              <Button fullWidth variant="light" color="violet" onClick={() => setView('adminLogin')}>
                Войти для УК
              </Button>
            </Stack>
          </Card>
        </SimpleGrid>
      </Stack>
    </PublicLayout>
  )
}
