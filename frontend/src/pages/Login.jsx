import { useState } from 'react'
import { Card, Stack, Title, Text, TextInput, PasswordInput, Button, Alert, Anchor } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'

export default function Login() {
  const { setView, signIn, signOut, toast } = useApp()

  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!secretKey.trim()) {
      setError('Укажите ключ доступа к системе')
      return
    }
    setLoading(true)
    try {
      const me = await signIn(login.trim(), password, secretKey.trim())
      if (me.role === 'admin') {
        await signOut()
        setError('Это аккаунт управляющей компании. Воспользуйтесь отдельным входом для УК.')
        return
      }
      setView('resident')
      toast('Вы вошли в личный кабинет', 'ok', 'Успешный вход')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout size="xs">
      <Card withBorder radius="lg" padding="lg">
        <Stack gap="xs" mb="md">
          <Title order={3}>Вход для жильца</Title>
          <Text size="sm" c="dimmed">Укажите логин и пароль, выданные при регистрации</Text>
        </Stack>

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Логин"
              value={login}
              onChange={e => setLogin(e.currentTarget.value)}
              placeholder="ivan"
              withAsterisk
              aria-label="Логин"
            />

            <PasswordInput
              label="Пароль"
              value={password}
              onChange={e => setPassword(e.currentTarget.value)}
              placeholder="••••••"
              withAsterisk
              aria-label="Пароль"
            />

            <TextInput
              label="Ключ доступа к системе"
              value={secretKey}
              onChange={e => setSecretKey(e.currentTarget.value)}
              placeholder="Ключ доступа"
              withAsterisk
              aria-label="Ключ доступа к системе"
            />

            {error && (
              <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
                {error}
              </Alert>
            )}

            <Button type="submit" fullWidth loading={loading}>Войти</Button>
          </Stack>
        </form>

        <Text size="sm" c="dimmed" ta="center" mt="md">
          Ещё не зарегистрированы?{' '}
          <Anchor component="button" type="button" onClick={() => setView('register')}>
            Зарегистрироваться
          </Anchor>
        </Text>
      </Card>
    </PublicLayout>
  )
}
