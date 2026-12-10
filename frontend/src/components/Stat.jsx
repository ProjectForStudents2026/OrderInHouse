import { Card, Text, Group, ThemeIcon } from '@mantine/core'

/* Показатель: иконка-акцент, подпись, крупная цифра, подсказка */
export default function Stat({ label, value, hint, color = 'teal', icon: Icon }) {
  return (
    <Card
      withBorder
      radius="lg"
      padding="lg"
      className="stat-card"
      style={{ borderLeft: `3px solid var(--mantine-color-${color}-6)` }}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <div style={{ minWidth: 0 }}>
          <Text size="sm" c="dimmed" fw={500}>{label}</Text>
          <Text fz={30} fw={800} lh={1.15} mt={6} c={color} style={{ letterSpacing: '-0.02em' }}>
            {value}
          </Text>
          {hint && <Text size="xs" c="dimmed" mt={6}>{hint}</Text>}
        </div>
        {Icon && (
          <ThemeIcon variant="light" color={color} size={40} radius="md">
            <Icon size={22} />
          </ThemeIcon>
        )}
      </Group>
    </Card>
  )
}
