import { Card, Text, Group, ThemeIcon, Badge } from '@mantine/core'

export default function Stat({ label, value, hint, color = 'teal', icon: Icon, badge }) {
  return (
    <Card
      withBorder
      radius="lg"
      padding="lg"
      className="stat-card"
      style={{ '--card-accent': `var(--mantine-color-${color}-5)` }}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm" style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ minWidth: 0 }}>
          <Group gap={8} wrap="nowrap">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: '0.06em' }}>
              {label}
            </Text>
            {badge && (
              <Badge size="xs" color={color} variant="light" radius="sm">
                {badge}
              </Badge>
            )}
          </Group>
          <Text fz={28} fw={800} lh={1.15} mt={8} c={color} className="stat-card-value">
            {value}
          </Text>
          {hint && <Text size="xs" c="dimmed" mt={6}>{hint}</Text>}
        </div>
        {Icon && (
          <ThemeIcon variant="light" color={color} size={42} radius="md">
            <Icon size={22} />
          </ThemeIcon>
        )}
      </Group>
    </Card>
  )
}
