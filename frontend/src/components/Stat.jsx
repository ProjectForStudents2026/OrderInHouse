import { Card, Text, Group, ThemeIcon, Badge } from '@mantine/core'

export default function Stat({ label, value, hint, color = 'teal', icon: Icon, badge }) {
  return (
    <Card
      withBorder
      radius="md"
      padding="lg"
      className="stat-card"
      style={{ '--card-accent': `var(--mantine-color-${color}-5)` }}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <div style={{ minWidth: 0 }}>
          <Group gap={8} wrap="nowrap">
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: '0.08em' }}>
              {label}
            </Text>
            {badge && (
              <Badge size="xs" color={color} variant="light" radius="xs">
                {badge}
              </Badge>
            )}
          </Group>
          <Text fz={30} fw={700} lh={1.12} mt={10} c={color} className="stat-card-value">
            {value}
          </Text>
          {hint && <Text size="xs" c="dimmed" mt={8}>{hint}</Text>}
        </div>
        {Icon && (
          <ThemeIcon variant="light" color={color} size={42} radius="sm">
            <Icon size={21} stroke={1.8} />
          </ThemeIcon>
        )}
      </Group>
    </Card>
  )
}
