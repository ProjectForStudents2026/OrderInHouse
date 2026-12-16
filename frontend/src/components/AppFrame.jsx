import { useEffect, useState } from 'react'
import {
  AppShell, Badge, Group, Indicator, NavLink, Stack, Text,
  UnstyledButton, Menu
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconLogout, IconDots, IconUserCircle } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { api, fileUrl } from '../lib/api.js'
import Logo from './Logo.jsx'
import ProfileBlock from './ProfileBlock.jsx'
import HouseSwitcher, { AddHouseButton } from './HouseSwitcher.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import SnowToggle from './SnowToggle.jsx'
import NotificationsMenu from './NotificationsMenu.jsx'

function useActiveRequestsCount() {
  const { isAdmin, activeHouseId } = useApp()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!isAdmin) { setCount(0); return }
    const path = activeHouseId ? `/admin/requests/active-count?house_id=${activeHouseId}` : null
    if (!path) { setCount(0); return }
    let alive = true
    const load = () => {
      api.get(path)
        .then(r => { if (alive) setCount(r?.count || 0) })
        .catch(() => {  })
    }
    load()
    const timer = setInterval(load, 15000)
    return () => { alive = false; clearInterval(timer) }
  }, [isAdmin, activeHouseId])

  return count
}

export default function AppFrame({ sections, value, onChange, children }) {
  const { user, isAdmin, authUser, signOut } = useApp()
  const isMobile = useMediaQuery('(max-width: 48em)', false, { getInitialValueInEffect: false })
  const requestsCount = useActiveRequestsCount()

  const residentHouse = user && !isAdmin ? user.houseAddress : null

  const visibleSections = isMobile && sections.length > 5
    ? sections.slice(0, 5)
    : sections
  const hiddenSections = isMobile && sections.length > 5
    ? sections.slice(5)
    : []
  const moreActive = hiddenSections.some(s => s.value === value)

  return (
    <AppShell
      header={{ height: 64 }}
      navbar={isMobile ? undefined : { width: 252 }}
      footer={isMobile ? { height: 70 } : undefined}
      padding={{ base: 'md', sm: 'lg' }}
    >
      <AppShell.Header>
        <Group h="100%" px={{ base: 'sm', sm: 'lg' }} gap="xs" justify="space-between" wrap="nowrap">
          <Group gap={{ base: 'xs', sm: 'md' }} wrap="nowrap" style={{ minWidth: 0, overflow: 'hidden' }}>
            <Logo onClick={() => onChange(sections[0].value)} />
            {residentHouse && (
              <Badge variant="light" color="gray" radius="xl" size="sm" visibleFrom="sm">
                {residentHouse}
              </Badge>
            )}
          </Group>

          <Group gap={{ base: 2, sm: 6 }} wrap="nowrap" style={{ flexShrink: 0 }}>
            {isAdmin && (
              <Group gap={4} wrap="nowrap">
                <HouseSwitcher />
                <AddHouseButton onAdd={() => onChange('houses')} />
              </Group>
            )}
            <NotificationsMenu />
            <SnowToggle />
            <ThemeToggle />
            <Menu
              position="bottom-end"
              offset={10}
              radius="md"
              shadow="md"
              withinPortal
              floatingStrategy="fixed"
              width={220}
            >
              <Menu.Target>
                <UnstyledButton aria-label="Профиль" className="yd-profile-trigger">
                  <ProfileBlock
                    role={isAdmin ? 'admin' : 'resident'}
                    name={authUser?.fio}
                    avatarUrl={authUser?.avatar_url ? fileUrl(authUser.avatar_url) : null}
                    compact={isMobile}
                  />
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label truncate>{authUser?.fio || (isAdmin ? 'Администратор УК' : 'Жилец')}</Menu.Label>
                <Menu.Item
                  leftSection={<IconUserCircle size={16} />}
                  onClick={() => onChange('profile')}
                >
                  Личный кабинет
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconLogout size={16} />}
                  color="red"
                  onClick={signOut}
                >
                  Выйти
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      {!isMobile && (
        <AppShell.Navbar p="md">
          <Text size="10px" fw={800} tt="uppercase" c="dimmed" px={12} mb={8} style={{ letterSpacing: '0.08em' }}>
            {isAdmin ? 'Управление домом' : 'Личный кабинет'}
          </Text>
          <Stack gap={4}>
            {sections.map(s => (
              <NavLink
                key={s.value}
                label={s.label}
                leftSection={<s.icon size={18} stroke={1.8} />}
                rightSection={s.value === 'requests' && requestsCount > 0 ? (
                  <Badge size="sm" circle color="red">{requestsCount > 99 ? '99+' : requestsCount}</Badge>
                ) : null}
                active={value === s.value}
                onClick={() => onChange(s.value)}
                variant="light"
              />
            ))}
          </Stack>
        </AppShell.Navbar>
      )}

      <AppShell.Main>
        <div className="yd-main-container">{children}</div>
      </AppShell.Main>

      {isMobile && (
        <AppShell.Footer>
          <Group h="100%" justify="space-around" wrap="nowrap" px={4}>
            {visibleSections.map(s => (
              <BottomTab
                key={s.value}
                icon={s.icon}
                label={s.shortLabel || s.label}
                active={value === s.value}
                badge={s.value === 'requests' ? requestsCount : 0}
                onClick={() => onChange(s.value)}
              />
            ))}
            {hiddenSections.length > 0 && (
              <Menu
                position="top-end"
                offset={10}
                radius="md"
                shadow="md"
                withinPortal
                floatingStrategy="fixed"
              >
                <Menu.Target>
                  <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex' }}>
                    <BottomTab icon={IconDots} label="Ещё" active={moreActive} />
                  </div>
                </Menu.Target>
                <Menu.Dropdown p={4}>
                  <Stack gap={2}>
                    {hiddenSections.map(s => (
                      <Menu.Item
                        key={s.value}
                        leftSection={<s.icon size={18} />}
                        onClick={() => onChange(s.value)}
                        aria-current={value === s.value ? 'page' : undefined}
                        style={{
                          borderRadius: 8,
                          background: value === s.value ? 'var(--mantine-color-teal-light)' : undefined,
                          color: value === s.value ? 'var(--mantine-color-teal-7)' : undefined
                        }}
                      >
                        <Text size="sm" fw={value === s.value ? 600 : 400}>{s.label}</Text>
                      </Menu.Item>
                    ))}
                  </Stack>
                </Menu.Dropdown>
              </Menu>
            )}
          </Group>
        </AppShell.Footer>
      )}
    </AppShell>
  )
}

function BottomTab({ icon: Icon, label, active, onClick, badge = 0 }) {
  return (
    <UnstyledButton
      onClick={onClick}
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      style={{ flex: '1 1 0', minWidth: 0, minHeight: 44, padding: '4px 2px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}
    >
      <Indicator disabled={!badge} label={badge > 99 ? '99+' : badge} size={16} color="red" offset={2}>
        <Icon size={20} color={active ? 'var(--mantine-color-teal-6)' : 'var(--mantine-color-gray-6)'} />
      </Indicator>
      <Text size="10px" c={active ? 'teal' : 'dimmed'} fw={active ? 600 : 400} lh={1.1} style={{ whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</Text>
    </UnstyledButton>
  )
}
