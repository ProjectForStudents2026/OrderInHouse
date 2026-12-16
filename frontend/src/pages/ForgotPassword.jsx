import { useEffect, useState } from 'react'
import {
  Card, Stack, Title, Text, TextInput, PasswordInput, Button, Alert, Anchor, Group
} from '@mantine/core'
import { IconAlertTriangle, IconMail, IconKey, IconArrowLeft, IconCircleCheck } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../lib/api.js'
import PublicLayout from '../components/PublicLayout.jsx'

export default function ForgotPassword() {
  const { setView, toast } = useApp()

  const [step, setStep] = useState(1)
  const [identifier, setIdentifier] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [maskedEmail, setMaskedEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown(c => (c > 1 ? c - 1 : 0)), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  async function requestCode(e) {
    e?.preventDefault()
    setError('')
    if (!identifier.trim()) { setError('Укажите логин или привязанную почту'); return }
    if (!secretKey.trim()) { setError('Укажите ключ доступа к системе'); return }
    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', {
        identifier: identifier.trim(),
        secret_key: secretKey.trim(),
      })
      setMaskedEmail(res.masked_email || '')
      setStep(2)
      setCooldown(60)
      toast('Код отправлен на привязанную почту', 'ok', 'Проверьте почту')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleReset(e) {
    e.preventDefault()
    setError('')
    const cleanCode = code.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleanCode)) { setError('Введите 6-значный код из письма'); return }
    if (newPassword.length < 6) { setError('Новый пароль должен быть не короче 6 символов'); return }
    if (newPassword !== confirmPassword) { setError('Пароли не совпадают'); return }
    setLoading(true)
    try {
      await api.post('/auth/reset-password', {
        identifier: identifier.trim(),
        code: cleanCode,
        new_password: newPassword,
        secret_key: secretKey.trim(),
      })
      toast('Пароль успешно обновлён. Войдите с новым паролем.', 'ok', 'Готово')
      setView('login')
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
          <Title order={3}>Восстановление пароля</Title>
          <Text size="sm" c="dimmed">
            {step === 1
              ? 'Укажите логин или привязанную электронную почту — мы отправим код подтверждения'
              : 'Введите код из письма и задайте новый пароль'}
          </Text>
        </Stack>

        {step === 1 ? (
          <form onSubmit={requestCode}>
            <Stack gap="md">
              <TextInput
                label="Логин или электронная почта"
                value={identifier}
                onChange={e => setIdentifier(e.currentTarget.value)}
                placeholder="ivan или ivan@example.com"
                leftSection={<IconMail size={16} />}
                withAsterisk
              />
              <TextInput
                label="Ключ доступа к системе"
                value={secretKey}
                onChange={e => setSecretKey(e.currentTarget.value)}
                placeholder="Ключ доступа"
                leftSection={<IconKey size={16} />}
                withAsterisk
              />

              {error && (
                <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
                  {error}
                </Alert>
              )}

              <Button type="submit" fullWidth loading={loading}>
                Отправить код на почту
              </Button>
            </Stack>
          </form>
        ) : (
          <form onSubmit={handleReset}>
            <Stack gap="md">
              <Alert color="teal" variant="light" icon={<IconCircleCheck size={18} />}>
                Код отправлен на {maskedEmail || 'привязанную почту'}. Срок действия — 15 минут.
              </Alert>

              <TextInput
                label="Код из письма (6 цифр)"
                value={code}
                onChange={e => setCode(e.currentTarget.value.replace(/[^\d]/g, '').slice(0, 6))}
                placeholder="000000"
                inputMode="numeric"
                maxLength={6}
                withAsterisk
                styles={{ input: { letterSpacing: '0.25em', fontWeight: 700, textAlign: 'center', fontSize: '1.1rem' } }}
              />

              <PasswordInput
                label="Новый пароль"
                value={newPassword}
                onChange={e => setNewPassword(e.currentTarget.value)}
                placeholder="Не короче 6 символов"
                withAsterisk
              />

              <PasswordInput
                label="Повторите новый пароль"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.currentTarget.value)}
                placeholder="••••••"
                withAsterisk
              />

              {error && (
                <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
                  {error}
                </Alert>
              )}

              <Button type="submit" fullWidth loading={loading}>
                Сохранить новый пароль
              </Button>

              <Group justify="space-between" wrap="wrap">
                <Anchor component="button" type="button" size="sm" onClick={() => { setStep(1); setError('') }}>
                  Изменить логин
                </Anchor>
                <Anchor
                  component="button"
                  type="button"
                  size="sm"
                  c={cooldown > 0 ? 'dimmed' : undefined}
                  onClick={() => { if (cooldown === 0 && !loading) requestCode() }}
                >
                  {cooldown > 0 ? `Повторно через ${cooldown} с` : 'Отправить код повторно'}
                </Anchor>
              </Group>
            </Stack>
          </form>
        )}

        <Group justify="center" mt="md">
          <Anchor component="button" type="button" size="sm" onClick={() => setView('login')}>
            <Group gap={4} wrap="nowrap">
              <IconArrowLeft size={14} />
              <span>Вернуться ко входу</span>
            </Group>
          </Anchor>
        </Group>
      </Card>
    </PublicLayout>
  )
}
