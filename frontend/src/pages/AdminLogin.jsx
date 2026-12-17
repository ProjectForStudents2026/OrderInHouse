import { useState } from 'react'
import { Card, Stack, Title, Text, TextInput, PasswordInput, Button, Alert, Anchor, ThemeIcon } from '@mantine/core'
import { IconAlertTriangle, IconBuildingSkyscraper, IconUser, IconLock } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'
import DemoCredentials from '../components/DemoCredentials.jsx'

export default function AdminLogin() {
  const { setView, signIn, signOut, toast } = useApp()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!login.trim() || !password) {
      const msg = 'Укажите логин и пароль'
      setError(msg)
      toast(msg, 'err', 'Ошибка входа')
      return
    }
    setLoading(true)
    try {
      const me = await signIn(login.trim(), password)
      if (me.role !== 'admin') {
        await signOut()
        const msg = 'Это аккаунт жильца. Войдите через личный кабинет жильца.'
        setError(msg)
        toast(msg, 'err', 'Ошибка входа')
        return
      }
      setView('admin')
      toast('Вы вошли в панель управления', 'ok', 'Успешный вход')
    } catch (err) {
      const msg = err.message || 'Неверный логин или пароль'
      setError(msg)
      toast(msg, 'err', 'Ошибка входа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout size="xs">
      <Card withBorder radius="md" padding="xl">
        <Stack gap="xs" mb="lg" align="center" ta="center">
          <ThemeIcon size={48} radius="sm" variant="light" color="violet">
            <IconBuildingSkyscraper size={24} stroke={1.8} />
          </ThemeIcon>
          <div className="yd-eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</div>
          <Title order={3}>Вход для УК</Title>
          <Text size="sm" c="dimmed">Авторизация в панели управления домом</Text>
        </Stack>

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Логин"
              value={login}
              onChange={e => setLogin(e.currentTarget.value)}
              placeholder="admin"
              leftSection={<IconUser size={16} />}
              withAsterisk
              aria-label="Логин"
            />
            <PasswordInput
              label="Пароль"
              value={password}
              onChange={e => setPassword(e.currentTarget.value)}
              placeholder="••••••"
              leftSection={<IconLock size={16} />}
              withAsterisk
              aria-label="Пароль"
            />

            {error && (
              <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
                {error}
              </Alert>
            )}

            <Button
              type="submit"
              fullWidth
              size="md"
              color="violet"
              loading={loading}
            >
              Войти в панель управления
            </Button>
          </Stack>
        </form>

        <Text size="sm" ta="center" mt="md">
          <Anchor component="button" type="button" size="sm" onClick={() => setView('forgotPassword')}>
            Забыли пароль?
          </Anchor>
        </Text>

        <DemoCredentials login="admin" password="mCP456_kaAD" />
      </Card>
    </PublicLayout>
  )
}
