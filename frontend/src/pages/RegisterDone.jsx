import { Card, Stack, Title, Text, Button, ThemeIcon, Center } from '@mantine/core'
import { IconMailCheck } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'

/* Экран «Заявка отправлена» (A4) */
export default function RegisterDone() {
  const { setView } = useApp()

  return (
    <PublicLayout size="xs">
      <Card withBorder radius="lg" padding="xl">
        <Stack align="center" gap="sm">
          <ThemeIcon size={64} radius="xl" variant="light" color="teal">
            <IconMailCheck size={34} />
          </ThemeIcon>
          <Title order={3} ta="center">Заявка отправлена</Title>
          <Text c="dimmed" ta="center" size="sm">
            Ваша регистрация поступила в управляющую компанию. После проверки данных
            (ФИО, адреса и подтверждающего документа) доступ к личному кабинету будет открыт.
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
