import { useState } from 'react'
import { Card, Stack, Title, Text, TextInput, PasswordInput, Button, Alert, Anchor, ThemeIcon, Group } from '@mantine/core'
import { IconAlertTriangle, IconUser, IconKey, IconLock } from '@tabler/icons-react'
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
    if (!login.trim() || !password) {
      const msg = 'Укажите логин и пароль'
      setError(msg)
      toast(msg, 'err', 'Ошибка входа')
      return
    }
    if (!secretKey.trim()) {
      const msg = 'Укажите ключ доступа к системе'
      setError(msg)
      toast(msg, 'err', 'Ошибка входа')
      return
    }
    setLoading(true)
    try {
      const me = await signIn(login.trim(), password, secretKey.trim())
      if (me.role === 'admin') {
        await signOut()
        const msg = 'Это аккаунт управляющей компании. Воспользуйтесь отдельным входом для УК.'
        setError(msg)
        toast(msg, 'err', 'Ошибка входа')
        return
      }
      setView('resident')
      toast('Вы вошли в личный кабинет', 'ok', 'Успешный вход')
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
          <ThemeIcon size={48} radius="sm" variant="light" color="teal">
            <IconUser size={24} stroke={1.8} />
          </ThemeIcon>
          <div className="yd-eyebrow">ЛИЧНЫЙ КАБИНЕТ</div>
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

            <TextInput
              label="Ключ доступа к системе"
              value={secretKey}
              onChange={e => setSecretKey(e.currentTarget.value)}
              placeholder="Ключ доступа"
              leftSection={<IconKey size={16} />}
              withAsterisk
              aria-label="Ключ доступа к системе"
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
              color="teal"
              loading={loading}
            >
              Войти
            </Button>
          </Stack>
        </form>

        <Stack gap={6} align="center" mt="md">
          <Anchor component="button" type="button" size="sm" onClick={() => setView('forgotPassword')}>
            Забыли пароль?
          </Anchor>
          <Text size="sm" c="dimmed" ta="center">
            Ещё не зарегистрированы?{' '}
            <Anchor component="button" type="button" onClick={() => setView('register')}>
              Зарегистрироваться
            </Anchor>
          </Text>
        </Stack>
      </Card>
    </PublicLayout>
  )
}
