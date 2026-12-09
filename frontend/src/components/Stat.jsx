import { Card, Text } from '@mantine/core'

/* Показатель: подпись, крупная цифра (26px/700), подсказка */
export default function Stat({ label, value, hint, color }) {
  return (
    <Card withBorder radius="md" padding="lg">
      <Text size="sm" c="dimmed">{label}</Text>
      <Text fz={26} fw={700} c={color} lh={1.2} mt={4}>{value}</Text>
      {hint && <Text size="xs" c="dimmed" mt={4}>{hint}</Text>}
    </Card>
  )
}
