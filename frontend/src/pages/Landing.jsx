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
        <Card
          withBorder
          radius="lg"
          padding="xl"
          style={{
            overflow: 'hidden',
            backgroundImage:
              'linear-gradient(135deg, rgba(12,166,120,0.16), rgba(34,139,230,0.08) 55%, transparent 85%)',
          }}
        >
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" style={{ alignItems: 'center' }}>
            <Stack gap="xs">
              <Title order={1} fw={800}>Ясный Дом</Title>
              <Text c="dimmed">
                Прозрачное управление многоквартирным домом: казна и расшифровка расходов,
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
                  maxWidth: 440,
                  height: 'auto',
                  marginInline: 'auto',
                  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 38%)',
                  maskImage: 'linear-gradient(to bottom, transparent 0%, #000 38%)',
                }}
              />
            </Box>
          </SimpleGrid>
        </Card>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
          <Card withBorder radius="lg" padding="xl" h="100%">
            <Stack align="center" gap="sm" h="100%">
              <ThemeIcon size={52} radius="md" variant="light"><IconUser size={26} /></ThemeIcon>
              <Title order={3}>Жильцам</Title>
              <Text c="dimmed" ta="center" size="sm" style={{ flex: 1 }}>
                Личный кабинет: аварийные и плановые заявки, финансы дома,
                объявления и оплата взноса.
              </Text>
              <Button fullWidth onClick={() => setView('register')}>Зарегистрироваться</Button>
              <Button fullWidth variant="default" onClick={() => setView('login')}>Войти</Button>
            </Stack>
          </Card>

          <Card withBorder radius="lg" padding="xl" h="100%">
            <Stack align="center" gap="sm" h="100%">
              <ThemeIcon size={52} radius="md" variant="light" color="grape">
                <IconBuildingSkyscraper size={26} />
              </ThemeIcon>
              <Title order={3}>Управляющей компании</Title>
              <Text c="dimmed" ta="center" size="sm" style={{ flex: 1 }}>
                Панель управления домами: жильцы, платежи, заявки,
                работы и объявления.
              </Text>
              <Button fullWidth variant="light" color="grape" onClick={() => setView('adminLogin')}>
                Войти для УК
              </Button>
            </Stack>
          </Card>
        </SimpleGrid>
      </Stack>
    </PublicLayout>
  )
}
