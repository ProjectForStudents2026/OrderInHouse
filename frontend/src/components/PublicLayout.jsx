import { Box, Container, Group, Button } from '@mantine/core'
import { IconArrowRight } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'
import Logo from './Logo.jsx'

/* Публичная оболочка: шапка с логотипом и центрированная область (A4) */
export default function PublicLayout({ children, size = 'md' }) {
  const { setView, user, isAdmin } = useApp()

  const cabinetView = user ? 'resident' : isAdmin ? 'admin' : null

  return (
    <Box mih="100vh">
      <Box bg="white" style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
        <Container size="lg">
          <Group h={60} justify="space-between" wrap="nowrap">
            <Logo onClick={() => setView('landing')} />
            {cabinetView && (
              <Button
                size="sm"
                variant="light"
                rightSection={<IconArrowRight size={16} />}
                onClick={() => setView(cabinetView)}
              >
                Перейти в кабинет
              </Button>
            )}
          </Group>
        </Container>
      </Box>

      <Container size={size} py="xl">
        {children}
      </Container>
    </Box>
  )
}
