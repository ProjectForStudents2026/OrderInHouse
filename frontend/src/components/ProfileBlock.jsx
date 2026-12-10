import { Group, ThemeIcon, Text, Badge } from '@mantine/core'
import { IconUser, IconBuildingSkyscraper } from '@tabler/icons-react'

/* Блок профиля: аватар, первое слово ФИО (обрезка), значок роли */
export default function ProfileBlock({ role, name }) {
  const isAdmin = role === 'admin'
  const first = isAdmin ? 'Администратор' : (name || '').split(' ')[0]

  return (
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon radius="xl" variant="light" size={34}>
        {isAdmin ? <IconBuildingSkyscraper size={18} /> : <IconUser size={18} />}
      </ThemeIcon>
      <div style={{ maxWidth: 140, overflow: 'hidden', width: 'fit-content' }}>
        <Text size="sm" fw={600} truncate>{first}</Text>
        <div style={{ textAlign: 'right' }}>
          <Badge size="xs" variant="light" color={isAdmin ? 'grape' : 'teal'}>
            {isAdmin ? 'УК' : 'Жилец'}
          </Badge>
        </div>
      </div>
    </Group>
  )
}
