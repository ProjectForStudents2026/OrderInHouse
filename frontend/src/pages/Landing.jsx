import { Card, Stack, Title, Text, Button, ThemeIcon, SimpleGrid, Group, List, Box } from '@mantine/core'
import { IconUser, IconBuildingSkyscraper, IconInfoCircle, IconCheck } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'
import fonUrl from '../assets/fon.jpg'

export default function Landing() {
  const { setView } = useApp()

  return (
    <PublicLayout size="lg">
      <Box
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          backgroundImage: `url(${fonUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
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

        <Card withBorder radius="lg" padding="lg">
          <Group gap="xs" mb="md">
            <ThemeIcon variant="light" color="blue" radius="md" size={30}><IconInfoCircle size={18} /></ThemeIcon>
            <Text fw={700}>О проекте «Ясный Дом»</Text>
          </Group>
          <Text size="sm" c="dimmed">
            «Ясный Дом» — веб-система прозрачного управления многоквартирным домом.
            Жильцы видят, из чего складывается взнос и куда уходят деньги дома,
            подают заявки и получают ответы ИИ-помощника.
          </Text>
          <List
            size="sm"
            spacing={6}
            mt="sm"
            icon={
              <ThemeIcon size={20} radius="xl" variant="light" color="teal"><IconCheck size={12} /></ThemeIcon>
            }
          >
            <List.Item>Прозрачная казна дома и расшифровка расходов</List.Item>
            <List.Item>Заявки на устранение проблем с контролем статуса</List.Item>
            <List.Item>Объявления и планы работ от управляющей компании</List.Item>
            <List.Item>ИИ-помощник, отвечающий по данным вашего дома</List.Item>
          </List>
        </Card>
      </Stack>
    </PublicLayout>
  )
}
