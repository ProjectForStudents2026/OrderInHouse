import { useEffect, useState } from 'react'
import {
  Card, Stack, Title, Text, TextInput, PasswordInput, Button, Checkbox,
  FileInput, Anchor, Group, SimpleGrid, Alert, Autocomplete, Loader, Select
} from '@mantine/core'
import { IconUpload, IconAlertTriangle, IconPhone, IconMail } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../lib/api.js'
import { verifyPhone, verifyEmail, contactError } from '../lib/contacts.js'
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
  const [houseId, setHouseId] = useState(null)
  const [houseOptions, setHouseOptions] = useState([])
  const [housesLoading, setHousesLoading] = useState(true)
  const [entrance, setEntrance] = useState('')
  const [apartmentNumber, setApartmentNumber] = useState('')
  const [floor, setFloor] = useState('')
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

  useEffect(() => {
    let active = true
    api.get('/houses/available')
      .then(list => { if (active) setHouseOptions(list.map(h => ({ value: String(h.id), label: h.address }))) })
      .catch(() => { if (active) setHouseOptions([]) })
      .finally(() => { if (active) setHousesLoading(false) })
    return () => { active = false }
  }, [])

  function validate() {
    const e = {}
    if (!username.trim()) e.username = 'Укажите логин'
    if (!fio.trim()) e.fio = 'Укажите ФИО'
    const phoneDigits = phone.replace(/\D/g, '')
    if (!phone.trim()) e.phone = 'Укажите телефон'
    else if (!((phoneDigits.length === 11 && '78'.includes(phoneDigits[0])) || phoneDigits.length === 10)) e.phone = 'Некорректный номер телефона'
    if (!email.trim()) e.email = 'Укажите электронную почту'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Некорректный адрес электронной почты'
    if (!houseId) e.houseId = 'Выберите дом'
    if (!entrance.trim()) e.entrance = 'Укажите подъезд'
    if (!apartmentNumber.trim()) e.apartmentNumber = 'Укажите квартиру'
    if (!floor.trim()) e.floor = 'Укажите этаж'
    if (password.length < 6) e.password = 'Пароль должен быть не короче 6 символов'
    if (password2 !== password) e.password2 = 'Пароли не совпадают'
    if (!photos || photos.length === 0) e.photos = 'Приложите фото документа'
    if (!agree) e.agree = 'Необходимо принять соглашение'
    return e
  }

  async function checkContacts() {
    const res = {}
    const contactErrs = {}
    res.phone = await verifyPhone(phone)
    const phoneMsg = contactError('phone', res.phone)
    if (phoneMsg) contactErrs.phone = phoneMsg
    res.email = await verifyEmail(email)
    const emailMsg = contactError('email', res.email)
    if (emailMsg) contactErrs.email = emailMsg
    if (Object.keys(contactErrs).length) {
      setErrors(prev => ({ ...prev, ...contactErrs }))
      return null
    }
    return res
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

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    const checked = await checkContacts()
    if (!checked) return

    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('username', username.trim())
      fd.append('password', password)
      fd.append('fio', fio.trim())
      fd.append('phone', checked.phone?.phone || phone.trim())
      fd.append('email', checked.email?.email || email.trim())
      fd.append('house_id', houseId)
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
          <Text size="sm" c="dimmed">Аккаунт будет создан и сразу активирован — можно будет войти без ожидания</Text>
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
                onBlur={() => handleBlur('phone')}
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
                onBlur={() => handleBlur('email')}
                error={errors.email}
                placeholder="ivan@example.com"
                leftSection={<IconMail size={16} />}
                withAsterisk
                aria-label="Электронная почта"
              />
            </SimpleGrid>

            <Select
              label="Дом"
              description="Выберите дом из списка, добавленных УК"
              value={houseId}
              onChange={setHouseId}
              data={houseOptions}
              error={errors.houseId}
              disabled={housesLoading || houseOptions.length === 0}
              rightSection={housesLoading ? <Loader size="xs" /> : null}
              placeholder={!housesLoading && houseOptions.length === 0 ? 'Дома ещё не добавлены' : 'Выберите дом'}
              nothingFoundMessage="Ничего не найдено"
              searchable
              withAsterisk
              aria-label="Дом"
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
