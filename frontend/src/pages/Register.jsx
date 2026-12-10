import { useState } from 'react'
import {
  Card, Stack, Title, Text, TextInput, PasswordInput, Button, Checkbox,
  FileInput, Anchor, Group, SimpleGrid, Alert
} from '@mantine/core'
import { IconUpload, IconAlertTriangle, IconPhone, IconMail } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../lib/api.js'
import PublicLayout from '../components/PublicLayout.jsx'
import AgreementModal from '../components/AgreementModal.jsx'

export default function Register() {
  const { setView } = useApp()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [fio, setFio] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('')
  const [street, setStreet] = useState('')
  const [houseNumber, setHouseNumber] = useState('')
  const [entrance, setEntrance] = useState('')
  const [apartmentNumber, setApartmentNumber] = useState('')
  const [floor, setFloor] = useState('')
  const [photos, setPhotos] = useState([])
  const [agree, setAgree] = useState(false)
  const [agreeOpened, setAgreeOpened] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  function validate() {
    const e = {}
    if (!username.trim()) e.username = 'Укажите логин'
    if (!fio.trim()) e.fio = 'Укажите ФИО'
    if (!phone.trim()) e.phone = 'Укажите телефон'
    if (!email.trim()) e.email = 'Укажите электронную почту'
    if (!city.trim()) e.city = 'Укажите город'
    if (!street.trim()) e.street = 'Укажите улицу'
    if (!houseNumber.trim()) e.houseNumber = 'Укажите номер дома'
    if (!entrance.trim()) e.entrance = 'Укажите подъезд'
    if (!apartmentNumber.trim()) e.apartmentNumber = 'Укажите квартиру'
    if (!floor.trim()) e.floor = 'Укажите этаж'
    if (password.length < 6) e.password = 'Пароль должен быть не короче 6 символов'
    if (password2 !== password) e.password2 = 'Пароли не совпадают'
    if (!photos || photos.length === 0) e.photos = 'Приложите фото документа'
    if (!agree) e.agree = 'Необходимо принять соглашение'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    const fd = new FormData()
    fd.append('username', username.trim())
    fd.append('password', password)
    fd.append('fio', fio.trim())
    fd.append('phone', phone.trim())
    fd.append('email', email.trim())
    fd.append('city', city.trim())
    fd.append('street', street.trim())
    fd.append('house_number', houseNumber.trim())
    fd.append('entrance', entrance.trim())
    fd.append('apartment_number', apartmentNumber.trim())
    fd.append('floor', floor.trim())
    fd.append('agreement_accepted', String(agree))
    photos.forEach(file => fd.append('photos', file))

    setLoading(true)
    try {
      await api.postForm('/auth/register', fd)
      setView('registerDone')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout size="sm">
      <Card withBorder radius="lg" padding="lg">
        <Stack gap="xs" mb="md">
          <Title order={3}>Регистрация жильца</Title>
          <Text size="sm" c="dimmed">Заявка будет отправлена УК на проверку</Text>
        </Stack>

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Логин"
              value={username}
              onChange={e => setUsername(e.currentTarget.value)}
              error={errors.username}
              placeholder="ivan"
              withAsterisk
              aria-label="Логин"
            />

            <TextInput
              label="ФИО"
              value={fio}
              onChange={e => setFio(e.currentTarget.value)}
              error={errors.fio}
              placeholder="Иванов Иван Иванович"
              withAsterisk
              aria-label="ФИО"
            />

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <TextInput
                label="Телефон"
                value={phone}
                onChange={e => setPhone(e.currentTarget.value)}
                error={errors.phone}
                placeholder="+7 900 000-00-00"
                leftSection={<IconPhone size={16} />}
                withAsterisk
                aria-label="Телефон"
              />
              <TextInput
                label="Электронная почта"
                value={email}
                onChange={e => setEmail(e.currentTarget.value)}
                error={errors.email}
                placeholder="ivan@example.com"
                leftSection={<IconMail size={16} />}
                withAsterisk
                aria-label="Электронная почта"
              />
            </SimpleGrid>

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <TextInput
                label="Город"
                value={city}
                onChange={e => setCity(e.currentTarget.value)}
                error={errors.city}
                placeholder="Пенза"
                withAsterisk
                aria-label="Город"
              />
              <TextInput
                label="Улица"
                value={street}
                onChange={e => setStreet(e.currentTarget.value)}
                error={errors.street}
                placeholder="Садовая"
                withAsterisk
                aria-label="Улица"
              />
              <TextInput
                label="Дом"
                value={houseNumber}
                onChange={e => setHouseNumber(e.currentTarget.value)}
                error={errors.houseNumber}
                placeholder="7"
                withAsterisk
                aria-label="Номер дома"
              />
              <TextInput
                label="Подъезд"
                value={entrance}
                onChange={e => setEntrance(e.currentTarget.value)}
                error={errors.entrance}
                placeholder="1"
                withAsterisk
                aria-label="Номер подъезда"
              />
              <TextInput
                label="Квартира"
                value={apartmentNumber}
                onChange={e => setApartmentNumber(e.currentTarget.value)}
                error={errors.apartmentNumber}
                placeholder="4"
                withAsterisk
                aria-label="Номер квартиры"
              />
              <TextInput
                label="Этаж"
                value={floor}
                onChange={e => setFloor(e.currentTarget.value)}
                error={errors.floor}
                placeholder="5"
                withAsterisk
                aria-label="Этаж"
              />
            </SimpleGrid>

            <PasswordInput
              label="Пароль"
              description="Не короче 6 символов"
              value={password}
              onChange={e => setPassword(e.currentTarget.value)}
              error={errors.password}
              placeholder="••••••"
              withAsterisk
              aria-label="Пароль"
            />

            <PasswordInput
              label="Повторите пароль"
              value={password2}
              onChange={e => setPassword2(e.currentTarget.value)}
              error={errors.password2}
              placeholder="••••••"
              withAsterisk
              aria-label="Повторите пароль"
            />

            <FileInput
              label="Фото документа, подтверждающего личность"
              description="Обязательно. Скан или чёткое фото паспорта (главная страница)"
              value={photos}
              onChange={setPhotos}
              error={errors.photos}
              accept="image/*"
              multiple
              withAsterisk
              leftSection={<IconUpload size={16} />}
              placeholder="Выберите файл"
              aria-label="Фото документа"
            />

            <div>
              <Checkbox
                checked={agree}
                onChange={e => setAgree(e.currentTarget.checked)}
                error={errors.agree}
                aria-label="Согласие с условиями"
                label={
                  <Text size="sm">
                    Я согласен с{' '}
                    <Anchor component="button" type="button" onClick={() => setAgreeOpened(true)}>
                      пользовательским соглашением
                    </Anchor>{' '}
                    и правилами обработки персональных данных
                  </Text>
                }
              />
            </div>

            {formError && (
              <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />}>
                {formError}
              </Alert>
            )}

            <Button type="submit" fullWidth loading={loading}>Зарегистрироваться</Button>

            <Group justify="center">
              <Anchor component="button" type="button" size="sm" onClick={() => setView('login')}>
                Уже зарегистрированы? Войти
              </Anchor>
            </Group>
          </Stack>
        </form>
      </Card>

      <AgreementModal opened={agreeOpened} onClose={() => setAgreeOpened(false)} />
    </PublicLayout>
  )
}
