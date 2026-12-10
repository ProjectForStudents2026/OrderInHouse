import { useState } from 'react'
import {
  Stack, Card, Group, Text, Title, TextInput, Button, Avatar, Badge,
  SimpleGrid, ThemeIcon, PasswordInput, Divider, FileButton, ActionIcon
} from '@mantine/core'
import {
  IconDeviceFloppy, IconShieldLock, IconMapPin, IconCalendar,
  IconHome, IconPhone, IconMail, IconUserCircle, IconCamera, IconTrash
} from '@tabler/icons-react'
import { useApp } from '../../context/AppContext.jsx'
import { api, fileUrl } from '../../lib/api.js'
import { initials, formatDate, residentColor, residentStatusLabel } from '../../lib/utils.js'

/* Личный кабинет: данные профиля, адрес и безопасность */
export default function Profile() {
  const { authUser, refreshUser, toast } = useApp()
  const isAdmin = authUser?.role === 'admin'
  const avatarUrl = authUser?.avatar_url ? fileUrl(authUser.avatar_url) : null

  const [fio, setFio] = useState(authUser?.fio || '')
  const [phone, setPhone] = useState(authUser?.phone || '')
  const [email, setEmail] = useState(authUser?.email || '')
  const [entrance, setEntrance] = useState(authUser?.entrance || '')
  const [apartment, setApartment] = useState(authUser?.apartment_number || '')
  const [floor, setFloor] = useState(authUser?.floor || '')
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdError, setPwdError] = useState('')
  const [pwdSaving, setPwdSaving] = useState(false)

  if (!authUser) return null

  async function saveProfile(e) {
    e.preventDefault()
    const errs = {}
    if (!fio.trim()) errs.fio = 'Укажите ФИО'
    if (!phone.trim()) errs.phone = 'Укажите телефон'
    if (!email.trim()) errs.email = 'Укажите электронную почту'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setFormError('')
    setSaving(true)
    try {
      const body = { fio: fio.trim(), phone: phone.trim(), email: email.trim() }
      if (!isAdmin) {
        body.entrance = entrance.trim()
        body.apartment_number = apartment.trim()
        body.floor = floor.trim()
      }
      await api.patch('/me', body)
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
        <Text size="sm" c="dimmed">Ваши данные, адрес и безопасность аккаунта</Text>
      </Stack>

      {/* Шапка профиля */}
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

      {/* Данные профиля */}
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
                leftSection={<IconPhone size={16} />}
                error={errors.phone || undefined}
                withAsterisk
              />
              <TextInput
                label="Электронная почта"
                placeholder="ivan@example.com"
                value={email}
                onChange={e => setEmail(e.currentTarget.value)}
                leftSection={<IconMail size={16} />}
                error={errors.email || undefined}
                withAsterisk
              />
            </SimpleGrid>

            {!isAdmin && (
              <>
                <Divider label="Данные о квартире" labelPosition="left" />
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                  <TextInput
                    label="Подъезд"
                    value={entrance}
                    onChange={e => setEntrance(e.currentTarget.value)}
                  />
                  <TextInput
                    label="Квартира"
                    value={apartment}
                    onChange={e => setApartment(e.currentTarget.value)}
                  />
                  <TextInput
                    label="Этаж"
                    value={floor}
                    onChange={e => setFloor(e.currentTarget.value)}
                  />
                </SimpleGrid>
                <Group gap={6} wrap="nowrap">
                  <IconHome size={15} style={{ opacity: 0.6 }} />
                  <Text size="sm" c="dimmed">{authUser.house_address || 'Дом не указан'}</Text>
                </Group>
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

      {/* Безопасность */}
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
