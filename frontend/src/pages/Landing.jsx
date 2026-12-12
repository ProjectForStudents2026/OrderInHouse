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

        <Box style={{ display: 'flex', justifyContent: 'center' }}>
          <img
            src={fonUrl}
            alt="Ясный Дом"
            style={{ display: 'block', width: '100%', maxWidth: 400, height: 'auto' }}
          />
        </Box>
      </Stack>
    </PublicLayout>
  )
}
