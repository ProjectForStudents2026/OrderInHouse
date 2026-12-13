import { useEffect, useState } from 'react'
import {
  Card, Stack, Title, Text, TextInput, PasswordInput, Button, Checkbox,
  FileInput, Anchor, Group, SimpleGrid, Alert, Autocomplete, Loader
} from '@mantine/core'
import { IconUpload, IconAlertTriangle, IconPhone, IconMail } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../lib/api.js'
import PublicLayout from '../components/PublicLayout.jsx'
import AgreementModal from '../components/AgreementModal.jsx'
import AddressSelect from '../components/AddressSelect.jsx'

export default function Register() {
  const { setView } = useApp()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [fio, setFio] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [street, setStreet] = useState('')
  const [houseNumber, setHouseNumber] = useState('')
  const [cityFias, setCityFias] = useState('')
  const [streetFias, setStreetFias] = useState('')
  const [entrance, setEntrance] = useState('')
  const [apartmentNumber, setApartmentNumber] = useState('')
  const [floor, setFloor] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [photos, setPhotos] = useState([])
  const [agree, setAgree] = useState(false)
  const [agreeOpened, setAgreeOpened] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [fioOptions, setFioOptions] = useState([])
  const [fioLoading, setFioLoading] = useState(false)

  useEffect(() => {
    const text = fio.trim()
    if (text.length < 2) {
      setFioOptions([])
      return
    }
    setFioLoading(true)
    const timer = setTimeout(async () => {
      try {
        const list = await api.get(`/address/fio?query=${encodeURIComponent(text)}`)
        setFioOptions([...new Set(list.map(item => item.value))])
      } catch {
        setFioOptions([])
      } finally {
        setFioLoading(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [fio])

  function validate() {
    const e = {}
    if (!username.trim()) e.username = 'Укажите логин'
    if (!fio.trim()) e.fio = 'Укажите ФИО'
    if (!phone.trim()) e.phone = 'Укажите телефон'
    if (!email.trim()) e.email = 'Укажите электронную почту'
    if (!address.trim()) e.address = 'Укажите адрес'
    else if (!city.trim() || !street.trim() || !houseNumber.trim()) {
      e.address = 'Выберите адрес из подсказок или введите его как «город, улица, дом»'
    }
    if (!entrance.trim()) e.entrance = 'Укажите подъезд'
    if (!apartmentNumber.trim()) e.apartmentNumber = 'Укажите квартиру'
    if (!floor.trim()) e.floor = 'Укажите этаж'
    if (!secretKey.trim()) e.secretKey = 'Укажите ключ доступа к системе'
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

    setLoading(true)
    try {
      if (!streetFias) {
        const params = new URLSearchParams({ street: street.trim() })
        if (cityFias) params.set('city_fias_id', cityFias)
        else params.set('city', city.trim())
        const check = await api.get(`/address/verify-street?${params.toString()}`)
        if (check && check.valid === false) {
          setErrors({ street: 'Улица не найдена в указанном городе. Выберите вариант из подсказок.' })
          return
        }
      }

      const fd = new FormData()
      fd.append('secret_key', secretKey.trim())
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

            <Autocomplete
              label="ФИО"
              value={fio}
              onChange={setFio}
              data={fioOptions}
              filter={({ options }) => options}
              rightSection={fioLoading ? <Loader size="xs" /> : null}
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

            <AddressSelect
              value={address}
              onChange={({ address: a, city: c, street: s, house: h, cityFias: cf, streetFias: sf }) => {
                setAddress(a); setCity(c); setStreet(s); setHouseNumber(h)
                setCityFias(cf); setStreetFias(sf)
              }}
              error={errors.address}
            />

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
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

            <TextInput
              label="Ключ доступа к системе"
              value={secretKey}
              onChange={e => setSecretKey(e.currentTarget.value)}
              error={errors.secretKey}
              placeholder="Ключ доступа"
              withAsterisk
              aria-label="Ключ доступа к системе"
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
