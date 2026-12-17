import { Card, Stack, Title, Text, Button, ThemeIcon, Center } from '@mantine/core'
import { IconMailCheck } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'

export default function RegisterDone() {
  const { setView } = useApp()

  return (
    <PublicLayout size="xs">
      <Card withBorder radius="lg" padding="xl">
        <Stack align="center" gap="sm">
          <ThemeIcon size={64} radius="xl" variant="light" color="teal">
            <IconMailCheck size={34} />
          </ThemeIcon>
          <Title order={3} ta="center">Регистрация завершена</Title>
          <Text c="dimmed" ta="center" size="sm">
            Ваш аккаунт создан и подтверждён автоматически. Теперь можно войти в личный кабинет.
          </Text>
          <Center mt="sm" w="100%">
            <Button fullWidth onClick={() => setView('login')}>Перейти ко входу</Button>
          </Center>
          <Button variant="subtle" onClick={() => setView('landing')}>На главную</Button>
        </Stack>
      </Card>
    </PublicLayout>
  )
}
