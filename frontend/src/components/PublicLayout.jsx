import { Box, Container, Group, Button, Text } from '@mantine/core'
import { IconArrowRight } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import SnowToggle from './SnowToggle.jsx'

export default function PublicLayout({ children, size = 'md', fullBleed = false }) {
  const { setView, user, isAdmin } = useApp()

  const cabinetView = user ? 'resident' : isAdmin ? 'admin' : null

  return (
    <Box mih="100vh" style={{ display: 'flex', flexDirection: 'column' }}>
      <Box className="yd-public-header">
        <div className="yd-landing-container">
          <Group h={64} justify="space-between" wrap="nowrap" gap="md">
            <Logo onClick={() => setView('landing')} />

            <Group gap="xs" wrap="nowrap">
              {cabinetView && (
                <Button
                  size="sm"
                  color="teal"
                  rightSection={<IconArrowRight size={15} />}
                  aria-label="Перейти в кабинет"
                  onClick={() => setView(cabinetView)}
                >
                  <Text component="span" visibleFrom="xs">В кабинет</Text>
                </Button>
              )}
              <SnowToggle />
              <ThemeToggle />
            </Group>
          </Group>
        </div>
      </Box>

      {fullBleed ? (
        <Box style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</Box>
      ) : (
        <Container size={size} py="xl" style={{ flex: 1, width: '100%' }}>
          {children}
        </Container>
      )}
    </Box>
  )
}
