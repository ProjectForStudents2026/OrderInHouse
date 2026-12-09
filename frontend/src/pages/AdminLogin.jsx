import { useState } from 'react'
import { Card, Stack, Title, Text, TextInput, PasswordInput, Button, Alert } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'

export default function AdminLogin() {
  const { db, setIsAdmin, setView, toast } = useApp()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (login.trim() === db.admin.login && password.trim() === db.admin.password) {
      setIsAdmin(true)
      setView('admin')
      toast('Доступ к панели УК разрешён')
    } else {
      setError('Неверный логин или пароль')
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

            {error && (
              <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
                {error}
              </Alert>
            )}

            <Button type="submit" fullWidth color="grape">Войти в панель управления</Button>
          </Stack>
        </form>

        <Text size="xs" c="dimmed" ta="center" mt="md">
          Демо-доступ: логин <b>{db.admin.login}</b>, пароль <b>{db.admin.password}</b>
        </Text>
      </Card>
    </PublicLayout>
  )
}
