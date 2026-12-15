import { Box, Container, Group, Button, Text } from '@mantine/core'
import { IconArrowRight } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import SnowToggle from './SnowToggle.jsx'

export default function PublicLayout({ children, size = 'md' }) {
  const { setView, user, isAdmin } = useApp()

  const cabinetView = user ? 'resident' : isAdmin ? 'admin' : null

  return (
    <Box mih="100vh">
      <Box bg="var(--mantine-color-body)" style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}>
        <Container size="lg">
          <Group h={60} justify="space-between" wrap="nowrap">
            <Logo onClick={() => setView('landing')} />
            <Group gap="xs" wrap="nowrap">
              {cabinetView && (
                <Button
                  size="sm"
                  variant="light"
                  rightSection={<IconArrowRight size={16} />}
                  aria-label="Перейти в кабинет"
                  onClick={() => setView(cabinetView)}
                >
                  <Text component="span" visibleFrom="xs">Перейти в кабинет</Text>
                </Button>
              )}
              <SnowToggle />
              <ThemeToggle />
            </Group>
          </Group>
        </Container>
      </Box>

      <Container size={size} py="xl">
        {children}
      </Container>
    </Box>
  )
}
