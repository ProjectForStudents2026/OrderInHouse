import { useState } from 'react'
import { Card, Stack, Title, Text, Select, TextInput, PasswordInput, Button, Checkbox, FileInput, Anchor, Group } from '@mantine/core'
import { IconUpload } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { getHouse, houseApartments } from '../lib/db.js'
import { rid, today } from '../lib/utils.js'
import PublicLayout from '../components/PublicLayout.jsx'
import AgreementModal from '../components/AgreementModal.jsx'

export default function Register() {
  const { db, update, setView } = useApp()

  const [houseId, setHouseId] = useState(db.houses[0]?.id || null)
  const [apartment, setApartment] = useState('')
  const [fio, setFio] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [receiptFile, setReceiptFile] = useState(null)
  const [agree, setAgree] = useState(false)
  const [agreeOpened, setAgreeOpened] = useState(false)
  const [errors, setErrors] = useState({})

  const house = getHouse(db, houseId)
  const houseOptions = db.houses.map(h => ({ value: h.id, label: h.address }))
  const apartmentOptions = houseApartments(house).map(a => ({ value: a, label: 'Кв. ' + a }))

  function validate() {
    const e = {}
    if (!fio.trim()) e.fio = 'Укажите ФИО'
    if (!houseId) e.houseId = 'Выберите дом'
    if (houseId && !apartment) e.apartment = 'Выберите квартиру'

    if (houseId && apartment) {
      const inHouse = houseApartments(getHouse(db, houseId)).includes(apartment)
      if (!inHouse) e.apartment = 'Такой квартиры нет в доме'
      else {
        const same = db.residents.filter(r => r.houseId === houseId && r.apartment === apartment)
        if (same.some(r => r.status === 'approved')) e.apartment = 'Квартира уже зарегистрирована'
        else if (same.some(r => r.status === 'pending')) e.apartment = 'Заявка на эту квартиру уже на проверке'
      }
    }

    if (password.length < 6) e.password = 'Пароль должен быть не короче 6 символов'
    if (password2 !== password) e.password2 = 'Пароли не совпадают'
    if (!agree) e.agree = 'Необходимо принять соглашение'

    return e
  }

  function handleSubmit(e) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    const rec = {
      id: rid(), houseId, apartment, fio: fio.trim(), password,
      status: 'pending', receipt: receiptFile !== null, createdAt: today()
    }
    update(d => { d.residents.push(rec) })
    setView('registerDone')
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
            <Select
              label="Ваш дом"
              data={houseOptions}
              value={houseId}
              onChange={v => { setHouseId(v); setApartment('') }}
              error={errors.houseId}
              searchable
              allowDeselect={false}
              withAsterisk
              aria-label="Ваш дом"
            />

            <Select
              label="Номер квартиры"
              data={apartmentOptions}
              value={apartment}
              onChange={v => v && setApartment(v)}
              disabled={!houseId}
              error={errors.apartment}
              placeholder={houseId ? 'Выберите квартиру' : 'Сначала выберите дом'}
              searchable
              allowDeselect={false}
              withAsterisk
              aria-label="Номер квартиры"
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
              label="Фото квитанции (необязательно)"
              value={receiptFile}
              onChange={setReceiptFile}
              accept="image/*"
              leftSection={<IconUpload size={16} />}
              placeholder="Выберите файл"
              aria-label="Фото квитанции"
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

            <Button type="submit" fullWidth>Зарегистрироваться</Button>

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
