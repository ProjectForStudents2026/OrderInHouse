import { useState } from 'react'
import { Card, Stack, Title, Text, TextInput, PasswordInput, Button, Alert } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'

export default function AdminLogin() {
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
      if (me.role !== 'admin') {
        await signOut()
        setError('Это аккаунт жильца. Войдите через личный кабинет жильца.')
        return
      }
      setView('admin')
      toast('Вы вошли в панель управления', 'ok', 'Успешный вход')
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
          <Title order={3}>Вход для Управляющей Компании</Title>
          <Text size="sm" c="dimmed">Авторизация по логину и паролю</Text>
        </Stack>

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Логин"
              value={login}
              onChange={e => setLogin(e.currentTarget.value)}
              placeholder="admin"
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

            <Button type="submit" fullWidth color="grape" loading={loading}>
              Войти в панель управления
            </Button>
          </Stack>
        </form>
      </Card>
    </PublicLayout>
  )
}
