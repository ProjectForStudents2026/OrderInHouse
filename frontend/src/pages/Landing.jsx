import { Card, Stack, Title, Text, Button, ThemeIcon, SimpleGrid } from '@mantine/core'
import { IconUser, IconBuildingSkyscraper, IconCoins, IconChartPie, IconTool } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { money } from '../lib/utils.js'
import { treasury } from '../lib/db.js'
import PublicLayout from '../components/PublicLayout.jsx'
import Stat from '../components/Stat.jsx'

export default function Landing() {
  const { db, setView } = useApp()

  const totalTreasury = db.houses.reduce((s, h) => s + treasury(db, h.id), 0)
  const totalApartments = db.houses.reduce((s, h) => s + h.apartments, 0)
  const firstHouse = db.houses[0]

  return (
    <PublicLayout size="lg">
      <Stack gap="xl">
        <Card withBorder radius="lg" padding="xl">
          <Stack align="center" gap="sm">
            <Title order={1} ta="center">Ясный Дом</Title>
            <Text c="dimmed" ta="center" maw={620}>
              Связь жильцов и Управляющей Компании: заявки на ремонт, объявления дома
              и подтверждение оплаты взноса.
            </Text>
          </Stack>
        </Card>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
          <Card withBorder radius="lg" padding="xl">
            <Stack align="center" gap="sm">
              <ThemeIcon size={48} radius="md" variant="light"><IconUser size={24} /></ThemeIcon>
              <Title order={3}>Жильцам</Title>
              <Text c="dimmed" ta="center" size="sm">
                Регистрация и вход в личный кабинет: заявки, объявления дома и оплата взноса.
              </Text>
              <Button fullWidth onClick={() => setView('register')}>Зарегистрироваться</Button>
              <Button fullWidth variant="default" onClick={() => setView('login')}>Войти</Button>
            </Stack>
          </Card>

          <Card withBorder radius="lg" padding="xl">
            <Stack align="center" gap="sm">
              <ThemeIcon size={48} radius="md" variant="light" color="grape">
                <IconBuildingSkyscraper size={24} />
              </ThemeIcon>
              <Title order={3}>Управляющей компании</Title>
              <Text c="dimmed" ta="center" size="sm">
                Панель управления домами: жильцы, платежи, заявки и планирование работ.
              </Text>
              <Button fullWidth variant="light" color="grape" onClick={() => setView('adminLogin')}>
                Вход для УК
              </Button>
            </Stack>
          </Card>
        </SimpleGrid>

        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
          <Card withBorder radius="md" padding="lg">
            <ThemeIcon variant="light" mb="sm"><IconCoins size={20} /></ThemeIcon>
            <Text fw={700} mb={4}>Финансовая прозрачность</Text>
            <Text size="sm" c="dimmed">
              Казна дома, доходы и расходы, себестоимость и фиксированная маржа — всё открыто жильцам.
            </Text>
          </Card>
          <Card withBorder radius="md" padding="lg">
            <ThemeIcon variant="light" mb="sm" color="blue"><IconChartPie size={20} /></ThemeIcon>
            <Text fw={700} mb={4}>Контроль издержек</Text>
            <Text size="sm" c="dimmed">
              Калькулятор доходов и расходов с детализацией по каждой услуге. Экспорт отчёта в PDF.
            </Text>
          </Card>
          <Card withBorder radius="md" padding="lg">
            <ThemeIcon variant="light" mb="sm" color="orange"><IconTool size={20} /></ThemeIcon>
            <Text fw={700} mb={4}>Заявки и коммуникация</Text>
            <Text size="sm" c="dimmed">
              Подача экстренных и плановых заявок, отслеживание статуса и ИИ-бот для справок о финансах.
            </Text>
          </Card>
        </SimpleGrid>

        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
          <Stat label="Домов в управлении" value={db.houses.length} hint="под контролем УК" />
          <Stat label="Квартир всего" value={`${totalApartments} кв.`} hint="во всех домах" />
          <Stat label="Взнос с квартиры" value={money(firstHouse?.monthlyFee || 0)} color="blue" hint="в месяц" />
          <Stat label="Казна всех домов" value={money(totalTreasury)} color="teal" hint="общая сумма" />
        </SimpleGrid>

        <Text c="dimmed" size="sm" ta="center">
          Демо-доступ: жилец — выберите свой дом, квартиру 1 и пароль <b>demo1234</b>;
          УК — логин <b>admin</b>, пароль <b>admin123</b>.
        </Text>
      </Stack>
    </PublicLayout>
  )
}
