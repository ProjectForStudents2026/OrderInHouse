import { useState } from 'react'
import { Card, Stack, Title, Text, Select, PasswordInput, Button, Alert, Anchor } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { getHouse, houseApartments } from '../lib/db.js'
import PublicLayout from '../components/PublicLayout.jsx'

export default function Login() {
  const { db, setUser, setView, toast, RESIDENT_HOUSE_KEY, readMemory } = useApp()

  const saved = readMemory(RESIDENT_HOUSE_KEY)
  const [houseId, setHouseId] = useState(
    db.houses.some(h => h.id === saved) ? saved : (db.houses[0]?.id || null)
  )
  const [apartment, setApartment] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const house = getHouse(db, houseId)
  const houseOptions = db.houses.map(h => ({ value: h.id, label: h.address }))
  const apartmentOptions = houseApartments(house).map(a => ({ value: a, label: 'Кв. ' + a }))

  function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const r = db.residents.find(x =>
      x.houseId === houseId && x.apartment === apartment && x.password === password)

    if (!r) { setError('Неверный дом, номер квартиры или пароль'); return }
    if (r.status === 'rejected') { setError('Регистрация отклонена УК.'); return }

    try { localStorage.setItem(RESIDENT_HOUSE_KEY, houseId) } catch { /* ignore */ }
    setUser(r)
    setView('resident')
    toast('Вы вошли в личный кабинет')
  }

  return (
    <PublicLayout size="xs">
      <Card withBorder radius="lg" padding="lg">
        <Stack gap="xs" mb="md">
          <Title order={3}>Вход для жильца</Title>
          <Text size="sm" c="dimmed">Выберите свой дом, затем укажите квартиру и пароль</Text>
        </Stack>

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <Select
              label="Ваш дом"
              data={houseOptions}
              value={houseId}
              onChange={v => { setHouseId(v); setApartment('') }}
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
              placeholder={houseId ? 'Выберите квартиру' : 'Сначала выберите дом'}
              searchable
              allowDeselect={false}
              withAsterisk
              aria-label="Номер квартиры"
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

            <Button type="submit" fullWidth>Войти</Button>
          </Stack>
        </form>

        <Text size="sm" c="dimmed" ta="center" mt="md">
          Ещё не зарегистрированы?{' '}
          <Anchor component="button" type="button" onClick={() => setView('register')}>
            Зарегистрироваться
          </Anchor>
        </Text>
      </Card>
    </PublicLayout>
  )
}
