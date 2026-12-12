import { useEffect, useState } from 'react'
import {
  AppShell, Badge, Group, Indicator, NavLink, Drawer, Stack, Text,
  UnstyledButton, Menu, Popover
} from '@mantine/core'
import { useMediaQuery, useDisclosure } from '@mantine/hooks'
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
  const isMobile = useMediaQuery('(max-width: 48em)')
  const [moreOpened, more] = useDisclosure(false)
  const [profileOpened, profile] = useDisclosure(false)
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
      header={{ height: 60 }}
      navbar={isMobile ? undefined : { width: 240 }}
      footer={isMobile ? { height: 68 } : undefined}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px={{ base: 'sm', sm: 'md' }} gap="xs" justify="space-between" wrap="nowrap">
          <Group gap={{ base: 'xs', sm: 'md' }} wrap="nowrap" style={{ minWidth: 0 }}>
            <Logo onClick={() => onChange(sections[0].value)} />
            {residentHouse && (
              <Text size="sm" c="dimmed" visibleFrom="sm">дом «{residentHouse}»</Text>
            )}
          </Group>

          <Group gap={{ base: 2, sm: 6 }} wrap="nowrap">
            {isAdmin && (
              <Group gap={4} wrap="nowrap">
                <HouseSwitcher />
                <AddHouseButton onAdd={() => onChange('houses')} />
              </Group>
            )}
            <NotificationsMenu />
            <SnowToggle />
            <ThemeToggle />
            {isMobile ? (
              <UnstyledButton type="button" aria-label="Профиль" onClick={profile.open}>
                <ProfileBlock
                  role={isAdmin ? 'admin' : 'resident'}
                  name={authUser?.fio}
                  avatarUrl={authUser?.avatar_url ? fileUrl(authUser.avatar_url) : null}
                  compact
                />
              </UnstyledButton>
            ) : (
              <Menu position="bottom-end" withArrow shadow="md" width={220}>
                <Menu.Target>
                  <UnstyledButton aria-label="Профиль">
                    <ProfileBlock
                      role={isAdmin ? 'admin' : 'resident'}
                      name={authUser?.fio}
                      avatarUrl={authUser?.avatar_url ? fileUrl(authUser.avatar_url) : null}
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
            )}
          </Group>
        </Group>
      </AppShell.Header>

      {!isMobile && (
        <AppShell.Navbar p="sm">
          <Stack gap={4}>
            {sections.map(s => (
              <NavLink
                key={s.value}
                label={s.label}
                leftSection={<s.icon size={18} />}
                rightSection={s.value === 'requests' && requestsCount > 0 ? (
                  <Badge size="sm" circle color="red">{requestsCount > 99 ? '99+' : requestsCount}</Badge>
                ) : null}
                active={value === s.value}
                onClick={() => onChange(s.value)}
                variant="light"
                style={{ borderRadius: 8 }}
              />
            ))}
          </Stack>
        </AppShell.Navbar>
      )}

      <AppShell.Main>{children}</AppShell.Main>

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
              <Popover
                opened={moreOpened}
                onChange={o => (o ? more.open() : more.close())}
                position="top-end"
                offset={10}
                radius="md"
                shadow="md"
                withinPortal
              >
                <Popover.Target>
                  <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex' }}>
                    <BottomTab icon={IconDots} label="Ещё" active={moreActive} onClick={more.toggle} />
                  </div>
                </Popover.Target>
                <Popover.Dropdown p={4}>
                  <Stack gap={2}>
                    {hiddenSections.map(s => (
                      <UnstyledButton
                        key={s.value}
                        onClick={() => { onChange(s.value); more.close() }}
                        aria-current={value === s.value ? 'page' : undefined}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '7px 10px',
                          borderRadius: 8,
                          background: value === s.value ? 'var(--mantine-color-teal-light)' : 'transparent',
                          color: value === s.value ? 'var(--mantine-color-teal-7)' : undefined
                        }}
                      >
                        <s.icon size={18} />
                        <Text size="sm" fw={value === s.value ? 600 : 400}>{s.label}</Text>
                      </UnstyledButton>
                    ))}
                  </Stack>
                </Popover.Dropdown>
              </Popover>
            )}
          </Group>
        </AppShell.Footer>
      )}

      <Drawer opened={profileOpened} onClose={profile.close} title="Профиль" position="bottom" size="auto">
        <Stack gap={6}>
          <ProfileBlock
            role={isAdmin ? 'admin' : 'resident'}
            name={authUser?.fio}
            avatarUrl={authUser?.avatar_url ? fileUrl(authUser.avatar_url) : null}
          />
          <NavLink
            label="Личный кабинет"
            leftSection={<IconUserCircle size={18} />}
            onClick={() => { profile.close(); onChange('profile') }}
            variant="light"
            style={{ borderRadius: 8 }}
          />
          <NavLink
            label="Выйти"
            color="red"
            leftSection={<IconLogout size={18} />}
            onClick={() => { profile.close(); signOut() }}
            variant="light"
            style={{ borderRadius: 8 }}
          />
        </Stack>
      </Drawer>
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
