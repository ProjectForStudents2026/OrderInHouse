import {
  AppShell, Group, NavLink, Drawer, Stack, Text,
  UnstyledButton, ActionIcon, Tooltip, Box
} from '@mantine/core'
import { useMediaQuery, useDisclosure } from '@mantine/hooks'
import { IconLogout, IconDots } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import { getHouse } from '../lib/db.js'
import Logo from './Logo.jsx'
import ProfileBlock from './ProfileBlock.jsx'
import HouseSwitcher, { AddHouseButton } from './HouseSwitcher.jsx'
import NotificationBell from './NotificationBell.jsx'

/* Каркас кабинета: шапка + боковое меню (десктоп) или нижние вкладки (телефон) */
export default function AppFrame({ sections, value, onChange, children }) {
  const { user, isAdmin, logout, db } = useApp()
  const isMobile = useMediaQuery('(max-width: 48em)')
  const [moreOpened, more] = useDisclosure(false)

  /* У жильца в шапке — адрес его собственного дома */
  const residentHouse = user && !isAdmin ? getHouse(db, user.houseId) : null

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
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="md" wrap="nowrap">
            <Logo onClick={() => onChange(sections[0].value)} />
            {residentHouse && (
              <Text size="sm" c="dimmed" visibleFrom="sm">дом «{residentHouse.address}»</Text>
            )}
          </Group>

          <Group gap="sm" wrap="nowrap">
            {isAdmin && <HouseSwitcher />}
            {isAdmin && <AddHouseButton onAdd={() => onChange('houses')} />}
            {user && !isAdmin && <NotificationBell />}
            <Box visibleFrom="sm"><ProfileBlock role={isAdmin ? 'admin' : 'resident'} name={user?.fio} /></Box>
            <Tooltip label="Выйти">
              <ActionIcon variant="subtle" size="lg" onClick={logout} aria-label="Выйти">
                <IconLogout size={20} />
              </ActionIcon>
            </Tooltip>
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
              <BottomTab key={s.value} icon={s.icon} label={s.label} active={value === s.value} onClick={() => onChange(s.value)} />
            ))}
            {hiddenSections.length > 0 && (
              <BottomTab icon={IconDots} label="Ещё" active={moreActive} onClick={more.open} />
            )}
          </Group>
        </AppShell.Footer>
      )}

      <Drawer opened={moreOpened} onClose={more.close} title="Меню" position="bottom" size="auto">
        <Stack gap={6}>
          {hiddenSections.map(s => (
            <NavLink
              key={s.value}
              label={s.label}
              leftSection={<s.icon size={18} />}
              active={value === s.value}
              onClick={() => { onChange(s.value); more.close() }}
              variant="light"
              style={{ borderRadius: 8 }}
            />
          ))}
        </Stack>
      </Drawer>
    </AppShell>
  )
}

function BottomTab({ icon: Icon, label, active, onClick }) {
  return (
    <UnstyledButton
      onClick={onClick}
      style={{ flex: 1, minHeight: 44, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}
    >
      <Icon size={22} color={active ? 'var(--mantine-color-teal-6)' : 'var(--mantine-color-gray-6)'} />
      <Text size="10px" c={active ? 'teal' : 'dimmed'} fw={active ? 600 : 400}>{label}</Text>
    </UnstyledButton>
  )
}
