import { Group, Text } from '@mantine/core'
import logoUrl from '../assets/logo.png'

export default function Logo({ onClick, large }) {
  const size = large ? 40 : 34
  return (
    <Group gap="xs" wrap="nowrap" style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <img
        src={logoUrl}
        alt="Ясный Дом"
        style={{ display: 'block', height: size, width: 'auto' }}
      />
      <Text fw={800} size={large ? 22 : 19} visibleFrom="sm">Ясный Дом</Text>
    </Group>
  )
}
