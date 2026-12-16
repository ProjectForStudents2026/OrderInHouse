import { Stack, Title, Text, Button, SimpleGrid, Group, Box, ThemeIcon } from '@mantine/core'
import {
  IconUser, IconBuildingSkyscraper, IconArrowRight, IconWallet,
  IconClipboardList, IconFileTypePdf, IconMessageChatbot, IconCheck
} from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import PublicLayout from '../components/PublicLayout.jsx'
import fonUrl from '../assets/fon.png'

const RESIDENT_ITEMS = [
  'Аварийные и плановые заявки с контролем статуса',
  'Оплата взносов, история платежей и квитанция PDF',
  'Объявления дома, чат с УК и ИИ-помощник',
]

const ADMIN_ITEMS = [
  'Контроль баланса дома с защитой от ухода в минус',
  'Реестр жильцов, исполнителей, заявок и работ',
  'Финансовые отчёты и диаграммы в PDF и Excel',
]

export default function Landing() {
  const { setView } = useApp()

  return (
    <PublicLayout fullBleed>
      <div className="yd-landing-stage">
        <div className="yd-landing-container">
          {/* Hero */}
          <section className="yd-min-hero">
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing={{ base: 24, md: 48 }} style={{ alignItems: 'center' }}>
              <Stack gap="md">
                <Stack gap={8}>
                  <Title
                    order={1}
                    fz={{ base: 36, sm: 46, md: 54 }}
                    lh={1.04}
                    fw={700}
                  >
                    Ясный{' '}
                    <Text component="span" inherit className="yd-title-accent">
                      Дом
                    </Text>
                  </Title>

                  <Text fz={{ base: 'sm', sm: 'md' }} c="dimmed" lh={1.65} maw={480}>
                    Прозрачное управление многоквартирным домом: открытый баланс и расшифровка
                    расходов, заявки онлайн, квитанции PDF и ИИ-помощник.
                  </Text>
                </Stack>

                <div className="yd-min-stats">
                  <div>
                    <div className="yd-min-stat-num">100%</div>
                    <Text size="xs" c="dimmed" mt={2}>прозрачный баланс</Text>
                  </div>
                  <div>
                    <div className="yd-min-stat-num">24/7</div>
                    <Text size="xs" c="dimmed" mt={2}>заявки и ИИ-помощник</Text>
                  </div>
                  <div>
                    <div className="yd-min-stat-num">0 ₽</div>
                    <Text size="xs" c="dimmed" mt={2}>скрытых комиссий</Text>
                  </div>
                </div>
              </Stack>

              <Box style={{ display: 'flex', justifyContent: 'center' }}>
                <img
                  src={fonUrl}
                  alt=""
                  aria-hidden
                  className="yd-hero-building"
                />
              </Box>
            </SimpleGrid>
          </section>

          {/* Role Entry Cards */}
          <section id="roles" style={{ paddingBottom: 28 }}>
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              <div className="yd-min-role-card" style={{ '--card-accent': '#14b8a6' }}>
                <Group gap="sm" mb="md" style={{ position: 'relative', zIndex: 1 }}>
                  <ThemeIcon size={44} radius="md" variant="light" color="teal">
                    <IconUser size={22} stroke={1.8} />
                  </ThemeIcon>
                  <div>
                    <Title order={3} fz={20} lh={1.2}>Жильцам</Title>
                    <Text size="xs" c="dimmed">Личный кабинет собственника</Text>
                  </div>
                </Group>

                <Stack gap={10} mb="lg" style={{ flex: 1, position: 'relative', zIndex: 1 }}>
                  {RESIDENT_ITEMS.map((item) => (
                    <Group key={item} gap={10} wrap="nowrap" align="flex-start">
                      <IconCheck size={16} color="var(--mantine-color-teal-5)" style={{ marginTop: 2, flexShrink: 0 }} />
                      <Text size="sm" c="dimmed" lh={1.45}>{item}</Text>
                    </Group>
                  ))}
                </Stack>

                <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm" style={{ position: 'relative', zIndex: 1 }}>
                  <Button
                    size="md"
                    color="teal"
                    rightSection={<IconArrowRight size={15} />}
                    onClick={() => setView('register')}
                  >
                    Регистрация
                  </Button>
                  <Button size="md" variant="default" onClick={() => setView('login')}>
                    Войти
                  </Button>
                </SimpleGrid>
              </div>

              <div className="yd-min-role-card" style={{ '--card-accent': '#7c3aed' }}>
                <Group gap="sm" mb="md" style={{ position: 'relative', zIndex: 1 }}>
                  <ThemeIcon size={44} radius="md" variant="light" color="violet">
                    <IconBuildingSkyscraper size={22} stroke={1.8} />
                  </ThemeIcon>
                  <div>
                    <Title order={3} fz={20} lh={1.2}>Управляющей компании</Title>
                    <Text size="xs" c="dimmed">Панель управления домами</Text>
                  </div>
                </Group>

                <Stack gap={10} mb="lg" style={{ flex: 1, position: 'relative', zIndex: 1 }}>
                  {ADMIN_ITEMS.map((item) => (
                    <Group key={item} gap={10} wrap="nowrap" align="flex-start">
                      <IconCheck size={16} color="var(--mantine-color-violet-4)" style={{ marginTop: 2, flexShrink: 0 }} />
                      <Text size="sm" c="dimmed" lh={1.45}>{item}</Text>
                    </Group>
                  ))}
                </Stack>

                <div style={{ position: 'relative', zIndex: 1 }}>
                  <Button
                    fullWidth
                    size="md"
                    color="violet"
                    rightSection={<IconArrowRight size={15} />}
                    onClick={() => setView('adminLogin')}
                  >
                    Войти в панель УК
                  </Button>
                </div>
              </div>
            </SimpleGrid>
          </section>

          {/* Compact Rounded Features Bar */}
          <section id="advantages" style={{ paddingBottom: 24 }}>
            <div className="yd-advantages-box">
              <div className="yd-advantages-grid">
                <div className="yd-advantage-item">
                  <div className="yd-advantage-icon"><IconWallet size={19} /></div>
                  <div>
                    <Text fw={600} size="sm">Открытый баланс</Text>
                    <Text size="xs" c="dimmed" mt={2}>Все поступления и списания</Text>
                  </div>
                </div>
                <div className="yd-advantage-item">
                  <div className="yd-advantage-icon"><IconClipboardList size={19} /></div>
                  <div>
                    <Text fw={600} size="sm">Заявки онлайн</Text>
                    <Text size="xs" c="dimmed" mt={2}>Трекинг и назначение мастера</Text>
                  </div>
                </div>
                <div className="yd-advantage-item">
                  <div className="yd-advantage-icon"><IconFileTypePdf size={19} /></div>
                  <div>
                    <Text fw={600} size="sm">PDF и диаграммы</Text>
                    <Text size="xs" c="dimmed" mt={2}>Квитанции и отчёты в 1 клик</Text>
                  </div>
                </div>
                <div className="yd-advantage-item">
                  <div className="yd-advantage-icon"><IconMessageChatbot size={19} /></div>
                  <div>
                    <Text fw={600} size="sm">ИИ-помощник</Text>
                    <Text size="xs" c="dimmed" mt={2}>Ответы по данным вашего дома</Text>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Minimalist Footer */}
      <footer className="yd-min-footer">
        <div className="yd-landing-container">
          <Group justify="center">
            <Text size="xs" c="dimmed">© 2026 Ясный Дом</Text>
          </Group>
        </div>
      </footer>
    </PublicLayout>
  )
}
