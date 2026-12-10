import { Group, ThemeIcon, Text } from '@mantine/core'
import { IconSunHigh } from '@tabler/icons-react'

export default function Logo({ onClick, large }) {
  return (
    <Group gap="xs" wrap="nowrap" style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <ThemeIcon size={large ? 38 : 32} radius="md" variant="light">
        <IconSunHigh size={large ? 22 : 20} />
      </ThemeIcon>
      <Text fw={800} size={large ? 22 : 19}>Ясный Дом</Text>
    </Group>
  )
}
