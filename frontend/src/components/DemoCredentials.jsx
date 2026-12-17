import { Alert, Text } from '@mantine/core'
import { IconInfoCircle } from '@tabler/icons-react'

// Демо-доступы для презентации: показываются только с 18.12.2026, 10:50 (МСК).
const DEMO_FROM = new Date('2026-12-18T10:50:00+03:00')

export default function DemoCredentials({ login, password }) {
  if (Date.now() < DEMO_FROM.getTime()) return null
  return (
    <Alert color="yellow" variant="light" icon={<IconInfoCircle size={18} />} mt="md">
      <Text size="sm">
        Демо-доступ для презентации: логин <b>{login}</b>, пароль <b>{password}</b>
      </Text>
    </Alert>
  )
}
