import { Group, Avatar, Text, Badge } from '@mantine/core'
import { IconUser, IconBuildingSkyscraper } from '@tabler/icons-react'

export default function ProfileBlock({ role, name, avatarUrl, compact = false }) {
  const isAdmin = role === 'admin'
  const title = (name || '').trim() || (isAdmin ? 'Администратор' : 'Жилец')

  return (
    <Group gap="xs" wrap="nowrap">
      <Avatar
        radius="xl"
        size={34}
        variant="light"
        color={isAdmin ? 'grape' : 'teal'}
        src={avatarUrl || undefined}
      >
        {isAdmin ? <IconBuildingSkyscraper size={18} /> : <IconUser size={18} />}
      </Avatar>
      {!compact && (
        <div style={{ minWidth: 0 }}>
          <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>{title}</Text>
          <Badge size="xs" variant="light" color={isAdmin ? 'grape' : 'teal'}>
            {isAdmin ? 'Администратор УК' : 'Жилец'}
          </Badge>
        </div>
      )}
    </Group>
  )
}
