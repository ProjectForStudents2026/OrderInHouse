import { useEffect, useState } from 'react'
import {
  Stack, Card, Group, Text, Title, TextInput, Button, Avatar, Badge,
  SimpleGrid, ThemeIcon, PasswordInput, Divider, FileButton, ActionIcon, Alert
} from '@mantine/core'
import {
  IconDeviceFloppy, IconShieldLock, IconMapPin, IconCalendar,
  IconHome, IconPhone, IconMail, IconUserCircle, IconCamera, IconTrash,
  IconCircleCheck, IconAlertTriangle, IconSend
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { api, fileUrl } from '../../lib/api.js'
import { verifyPhone, verifyEmail, contactError } from '../../lib/contacts.js'
import { initials, formatDate, residentColor, residentStatusLabel } from '../../lib/utils.js'

export default function Profile() {
  const { authUser, refreshUser, toast } = useApp()
  const isAdmin = authUser?.role === 'admin'
  const avatarUrl = authUser?.avatar_url ? fileUrl(authUser.avatar_url) : null

  const [fio, setFio] = useState(authUser?.fio || '')
  const [phone, setPhone] = useState(authUser?.phone || '')
  const [email, setEmail] = useState(authUser?.email || '')
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdError, setPwdError] = useState('')
  const [pwdSaving, setPwdSaving] = useState(false)

  const [bindEmail, setBindEmail] = useState(authUser?.email || '')
  const [bindCode, setBindCode] = useState('')
  const [bindSent, setBindSent] = useState(false)
  const [bindLoading, setBindLoading] = useState(false)
  const [bindError, setBindError] = useState('')
  const [bindCooldown, setBindCooldown] = useState(0)

  useEffect(() => {
    if (bindCooldown <= 0) return
    const timer = setInterval(() => setBindCooldown(c => (c > 1 ? c - 1 : 0)), 1000)
    return () => clearInterval(timer)
  }, [bindCooldown])

  if (!authUser) return null

  async function requestEmailCode(e) {
    e?.preventDefault()
    const target = bindEmail.trim()
    if (!target || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(target)) {
      setBindError('Укажите корректный адрес электронной почты')
      return
    }
    setBindError('')
    setBindLoading(true)
    try {
      await api.post('/me/email/request', { email: target })
      setBindSent(true)
      setBindCooldown(60)
      toast('Код подтверждения отправлен на почту', 'ok', 'Проверьте почту')
    } catch (err) {
      setBindError(err.message)
    } finally {
      setBindLoading(false)
    }
  }

  async function confirmEmailCode(e) {
    e.preventDefault()
    const cleanCode = bindCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleanCode)) {
      setBindError('Введите 6-значный код из письма')
      return
    }
    setBindError('')
    setBindLoading(true)
    try {
      const updated = await api.post('/me/email/confirm', {
        email: bindEmail.trim(),
        code: cleanCode,
      })
      setEmail(updated.email || bindEmail.trim())
      setBindCode('')
      setBindSent(false)
      await refreshUser()
      toast('Электронная почта успешно привязана и подтверждена', 'ok', 'Почта привязана')
    } catch (err) {
      setBindError(err.message)
    } finally {
      setBindLoading(false)
    }
  }

  async function handleBlur(kind) {
    const value = kind === 'phone' ? phone : email
    if (!value.trim()) return
    const res = kind === 'phone' ? await verifyPhone(value) : await verifyEmail(value)
    const msg = contactError(kind, res)
    if (msg) {
      setErrors(prev => ({ ...prev, [kind]: msg }))
    } else {
      if (kind === 'phone' && res?.phone) setPhone(res.phone)
      if (kind === 'email' && res?.email) setEmail(res.email)
      setErrors(prev => {
        const next = { ...prev }
        delete next[kind]
        return next
      })
    }
  }

  async function saveProfile(e) {
    e.preventDefault()
    const errs = {}
    if (!fio.trim()) errs.fio = 'Укажите ФИО'
    const phoneDigits = phone.replace(/\D/g, '')
    if (!phone.trim()) errs.phone = 'Укажите телефон'
    else if (!((phoneDigits.length === 11 && '78'.includes(phoneDigits[0])) || phoneDigits.length === 10)) errs.phone = 'Некорректный номер телефона'
    if (!email.trim()) errs.email = 'Укажите электронную почту'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = 'Некорректный адрес электронной почты'
    setErrors(errs)
    if (Object.keys(errs).length) return

    const phoneRes = await verifyPhone(phone)
    const phoneMsg = contactError('phone', phoneRes)
    const emailRes = await verifyEmail(email)
    const emailMsg = contactError('email', emailRes)
    const contactErrs = {}
    if (phoneMsg) contactErrs.phone = phoneMsg
    if (emailMsg) contactErrs.email = emailMsg
    if (Object.keys(contactErrs).length) {
      setErrors(contactErrs)
      return
    }

    setFormError('')
    setSaving(true)
    try {
      await api.patch('/me', {
        fio: fio.trim(),
        phone: phoneRes?.phone || phone.trim(),
        email: emailRes?.email || email.trim(),
      })
      await refreshUser()
      toast('Профиль обновлён')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function uploadAvatar(file) {
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    setAvatarLoading(true)
    try {
      await api.postForm('/me/avatar', fd)
      await refreshUser()
      toast('Фото профиля обновлено')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setAvatarLoading(false)
    }
  }

  async function removeAvatar() {
    setAvatarLoading(true)
    try {
      await api.delete('/me/avatar')
      await refreshUser()
      toast('Фото профиля удалено')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setAvatarLoading(false)
    }
  }

  async function changePassword(e) {
    e.preventDefault()
    if (newPassword.length < 6) { setPwdError('Пароль не короче 6 символов'); return }
    if (newPassword !== confirmPassword) { setPwdError('Пароли не совпадают'); return }
    setPwdError('')
    setPwdSaving(true)
    try {
      await api.post('/me/password', { current_password: currentPassword, new_password: newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast('Пароль изменён')
    } catch (err) {
      setPwdError(err.message)
    } finally {
      setPwdSaving(false)
    }
  }

  return (
    <Stack gap="lg">
      <Stack gap={2}>
        <Title order={2}>Личный кабинет</Title>
        <Text size="sm" c="dimmed">Ваши данные и безопасность аккаунта</Text>
      </Stack>

      <Card radius="lg" padding="lg" withBorder className="hero-card">
        <Group gap="lg" wrap="wrap">
          <Stack gap={8} align="center">
            <Avatar
              size={96}
              radius="xl"
              variant="light"
              color={isAdmin ? 'grape' : 'teal'}
              src={avatarUrl || undefined}
            >
              <Text fz={32} fw={700}>{initials(authUser.fio)}</Text>
            </Avatar>
            <Group gap={6} justify="center">
              <FileButton onChange={uploadAvatar} accept="image/png,image/jpeg,image/webp,image/gif">
                {(props) => (
                  <Button
                    {...props}
                    size="compact-sm"
                    variant="light"
                    leftSection={<IconCamera size={15} />}
                    loading={avatarLoading}
                  >
                    {avatarUrl ? 'Заменить фото' : 'Загрузить фото'}
                  </Button>
                )}
              </FileButton>
              {avatarUrl && (
                <ActionIcon
                  variant="light"
                  color="red"
                  onClick={removeAvatar}
                  loading={avatarLoading}
                  aria-label="Удалить фото"
                >
                  <IconTrash size={16} />
                </ActionIcon>
              )}
            </Group>
          </Stack>
          <Stack gap={6} style={{ flex: 1, minWidth: 220 }}>
            <Text fw={800} fz={24} lh={1.15} style={{ letterSpacing: '-0.02em' }}>{authUser.fio}</Text>
            <Group gap="xs">
              <Badge variant="light" color={isAdmin ? 'grape' : 'teal'}>
                {isAdmin ? 'Управляющая компания' : 'Жилец'}
              </Badge>
              {!isAdmin && (
                <Badge variant="light" color={residentColor(authUser.status)}>
                  {residentStatusLabel(authUser.status)}
                </Badge>
              )}
              <Badge variant="light" color="gray">@{authUser.username}</Badge>
              <Badge
                variant="light"
                color={authUser.email_verified ? 'teal' : 'yellow'}
                leftSection={authUser.email_verified ? <IconCircleCheck size={12} /> : null}
              >
                {authUser.email_verified ? 'Почта подтверждена' : 'Почта не подтверждена'}
              </Badge>
            </Group>
            <Group gap="lg" mt={2} wrap="wrap">
              <Group gap={6} wrap="nowrap">
                <IconCalendar size={15} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">с {formatDate(authUser.created_at)}</Text>
              </Group>
              {!isAdmin && authUser.house_address && (
                <Group gap={6} wrap="nowrap">
                  <IconMapPin size={15} style={{ opacity: 0.6 }} />
                  <Text size="sm" c="dimmed">{authUser.house_address}</Text>
                </Group>
              )}
            </Group>
          </Stack>
        </Group>
      </Card>

      <Card withBorder radius="lg" padding="lg">
        <Group gap="xs" mb="md">
          <ThemeIcon variant="light" color="teal" radius="md" size={30}><IconUserCircle size={18} /></ThemeIcon>
          <Text fw={700}>Личные данные</Text>
        </Group>
        <form onSubmit={saveProfile}>
          <Stack gap="md">
            <TextInput
              label="ФИО"
              value={fio}
              onChange={e => setFio(e.currentTarget.value)}
              leftSection={<IconUserCircle size={16} />}
              error={errors.fio || formError || undefined}
              withAsterisk
            />
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <TextInput
                label="Телефон"
                placeholder="+7 900 000-00-00"
                value={phone}
                onChange={e => setPhone(e.currentTarget.value)}
                onBlur={() => handleBlur('phone')}
                leftSection={<IconPhone size={16} />}
                error={errors.phone || undefined}
                withAsterisk
              />
              <TextInput
                label="Электронная почта"
                placeholder="ivan@example.com"
                value={email}
                onChange={e => setEmail(e.currentTarget.value)}
                onBlur={() => handleBlur('email')}
                leftSection={<IconMail size={16} />}
                error={errors.email || undefined}
                withAsterisk
              />
            </SimpleGrid>

            {!isAdmin && (
              <>
                <Divider label="Данные о квартире" labelPosition="left" />
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                  <Stack gap={2}>
                    <Text size="xs" c="dimmed">Подъезд</Text>
                    <Text fw={600}>{authUser.entrance || '—'}</Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" c="dimmed">Квартира</Text>
                    <Text fw={600}>{authUser.apartment_number || '—'}</Text>
                  </Stack>
                  <Stack gap={2}>
                    <Text size="xs" c="dimmed">Этаж</Text>
                    <Text fw={600}>{authUser.floor || '—'}</Text>
                  </Stack>
                </SimpleGrid>
                <Group gap={6} wrap="nowrap">
                  <IconHome size={15} style={{ opacity: 0.6 }} />
                  <Text size="sm" c="dimmed">{authUser.house_address || 'Дом не указан'}</Text>
                </Group>
                <Text size="xs" c="dimmed">
                  Адрес дома и данные о квартире изменяет управляющая компания.
                </Text>
              </>
            )}

            <Button
              type="submit"
              loading={saving}
              leftSection={<IconDeviceFloppy size={16} />}
              style={{ alignSelf: 'flex-start' }}
            >
              Сохранить изменения
            </Button>
          </Stack>
        </form>
      </Card>

      <Card withBorder radius="lg" padding="lg">
        <Group justify="space-between" wrap="wrap" gap="xs" mb="sm">
          <Group gap="xs">
            <ThemeIcon variant="light" color="blue" radius="md" size={30}><IconMail size={18} /></ThemeIcon>
            <Text fw={700}>Привязка электронной почты</Text>
          </Group>
          <Badge
            variant="light"
            color={authUser.email_verified ? 'teal' : 'yellow'}
            leftSection={authUser.email_verified ? <IconCircleCheck size={13} /> : null}
          >
            {authUser.email_verified ? `Подтверждена: ${authUser.email}` : 'Не подтверждена'}
          </Badge>
        </Group>
        <Text size="sm" c="dimmed" mb="md">
          Привязанная и подтверждённая почта используется для восстановления пароля, если вы его забудете.
        </Text>

        <Stack gap="md">
          <form onSubmit={requestEmailCode}>
            <Group align="flex-end" wrap="wrap" gap="sm">
              <TextInput
                label="Адрес электронной почты"
                placeholder="ivan@example.com"
                value={bindEmail}
                onChange={e => { setBindEmail(e.currentTarget.value); setBindSent(false) }}
                leftSection={<IconMail size={16} />}
                style={{ flex: 1, minWidth: 220 }}
                required
              />
              <Button
                type="submit"
                variant="light"
                leftSection={<IconSend size={15} />}
                loading={bindLoading && !bindSent}
                disabled={bindCooldown > 0}
              >
                {bindCooldown > 0 ? `Повторно через ${bindCooldown} с` : 'Отправить код'}
              </Button>
            </Group>
          </form>

          {bindSent && (
            <form onSubmit={confirmEmailCode}>
              <Stack gap="sm">
                <Alert color="teal" variant="light" icon={<IconCircleCheck size={18} />}>
                  Код отправлен на {bindEmail.trim()}. Введите 6 цифр из письма (срок действия — 15 минут).
                </Alert>
                <Group align="flex-end" wrap="wrap" gap="sm">
                  <TextInput
                    label="Код подтверждения"
                    placeholder="000000"
                    value={bindCode}
                    onChange={e => setBindCode(e.currentTarget.value.replace(/[^\d]/g, '').slice(0, 6))}
                    inputMode="numeric"
                    maxLength={6}
                    w={180}
                    styles={{ input: { letterSpacing: '0.2em', fontWeight: 700, textAlign: 'center' } }}
                    required
                  />
                  <Button type="submit" loading={bindLoading} leftSection={<IconCircleCheck size={16} />}>
                    Подтвердить почту
                  </Button>
                </Group>
              </Stack>
            </form>
          )}

          {bindError && (
            <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
              {bindError}
            </Alert>
          )}
        </Stack>
      </Card>

      <Card withBorder radius="lg" padding="lg">
        <Group gap="xs" mb="md">
          <ThemeIcon variant="light" color="orange" radius="md" size={30}><IconShieldLock size={18} /></ThemeIcon>
          <Text fw={700}>Безопасность</Text>
        </Group>
        <form onSubmit={changePassword}>
          <Stack gap="md">
            <PasswordInput
              label="Текущий пароль"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.currentTarget.value)}
              w={{ base: '100%', sm: 320 }}
              required
            />
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <PasswordInput
                label="Новый пароль"
                value={newPassword}
                onChange={e => setNewPassword(e.currentTarget.value)}
                error={pwdError || undefined}
                required
              />
              <PasswordInput
                label="Повторите новый пароль"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.currentTarget.value)}
                required
              />
            </SimpleGrid>
            <Button
              type="submit"
              variant="light"
              loading={pwdSaving}
              leftSection={<IconShieldLock size={16} />}
              style={{ alignSelf: 'flex-start' }}
            >
              Сменить пароль
            </Button>
          </Stack>
        </form>
      </Card>
    </Stack>
  )
}
