import { Group, Avatar, Text, Badge } from '@mantine/core'
import { IconUser, IconBuildingSkyscraper } from '@tabler/icons-react'

/* Блок профиля: аватар, ФИО и значок роли */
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
        <div style={{ maxWidth: 160, overflow: 'hidden' }}>
          <Text size="sm" fw={600} truncate style={{ maxWidth: 160 }}>{title}</Text>
          <Badge size="xs" variant="light" color={isAdmin ? 'grape' : 'teal'}>
            {isAdmin ? 'Администратор УК' : 'Жилец'}
          </Badge>
        </div>
      )}
    </Group>
  )
}
