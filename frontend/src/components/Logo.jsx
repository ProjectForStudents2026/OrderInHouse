import { Group, ThemeIcon, Text } from '@mantine/core'
import { IconBuildingCommunity } from '@tabler/icons-react'

export default function Logo({ onClick, large }) {
  return (
    <Group gap="xs" wrap="nowrap" style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <ThemeIcon
        size={large ? 40 : 34}
        radius="md"
        variant="gradient"
        gradient={{ from: 'teal.6', to: 'green.5', deg: 135 }}
        style={{ boxShadow: '0 6px 16px rgba(12, 166, 120, 0.35)' }}
      >
        <IconBuildingCommunity size={large ? 23 : 21} stroke={1.8} />
      </ThemeIcon>
      <Text fw={800} size={large ? 22 : 19}>Ясный Дом</Text>
    </Group>
  )
}
