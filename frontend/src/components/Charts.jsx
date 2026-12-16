import { Card, Group, Stack, Text, Box, Progress } from '@mantine/core'

export const CHART_COLORS = [
  '#0d9488',
  '#7c3aed',
  '#2563eb',
  '#14b8a6',
  '#f59e0b',
  '#ec4899',
  '#6366f1',
]

export function DonutChartCard({ eyebrow, title, items, centerValue, centerLabel, formatValue = v => String(v) }) {
  const valid = (items || []).filter(i => i.value > 0)
  const total = valid.reduce((s, i) => s + i.value, 0)
  const size = 152
  const stroke = 20
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r

  let offset = 0
  const arcs = valid.map((item, idx) => {
    const frac = total > 0 ? item.value / total : 0
    const len = frac * circ
    const arc = {
      ...item,
      color: item.color || CHART_COLORS[idx % CHART_COLORS.length],
      dashArray: `${Math.max(0, len - (valid.length > 1 ? 2 : 0))} ${circ}`,
      dashOffset: -offset,
      pct: total > 0 ? Math.round(frac * 100) : 0,
    }
    offset += len
    return arc
  })

  return (
    <Card withBorder radius="md" padding="lg" h="100%">
      <Stack gap="md" h="100%">
        <div>
          {eyebrow && <div className="yd-eyebrow" style={{ marginBottom: 4 }}>{eyebrow}</div>}
          <Text fw={700} size="md">{title}</Text>
        </div>

        {total <= 0 ? (
          <Text size="sm" c="dimmed" py="lg" ta="center">Нет данных для отображения</Text>
        ) : (
          <Group gap="lg" wrap="wrap" align="center" style={{ flex: 1 }}>
            <Box style={{ position: 'relative', width: size, height: size, flexShrink: 0, marginInline: 'auto' }}>
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke="var(--yd-divider)"
                  strokeWidth={stroke}
                />
                {arcs.map((a, idx) => (
                  <circle
                    key={idx}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={a.color}
                    strokeWidth={stroke}
                    strokeDasharray={a.dashArray}
                    strokeDashoffset={a.dashOffset}
                  />
                ))}
              </svg>
              <Stack
                gap={0}
                align="center"
                justify="center"
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none', textAlign: 'center', padding: 16 }}
              >
                <Text fw={700} size="sm" className="stat-card-value" lh={1.15}>
                  {centerValue}
                </Text>
                {centerLabel && (
                  <Text size="10px" c="dimmed" tt="uppercase" fw={600} mt={2}>
                    {centerLabel}
                  </Text>
                )}
              </Stack>
            </Box>

            <Stack gap={10} style={{ flex: 1, minWidth: 170 }}>
              {arcs.map((a, idx) => (
                <Group key={idx} justify="space-between" wrap="nowrap" gap="xs">
                  <Group gap={8} wrap="nowrap" style={{ minWidth: 0 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 2,
                        backgroundColor: a.color,
                        flexShrink: 0,
                      }}
                    />
                    <Text size="xs" truncate>{a.label}</Text>
                  </Group>
                  <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
                    <Text size="xs" fw={700} className="stat-card-value">{formatValue(a.value)}</Text>
                    <Text size="xs" c="dimmed" w={32} ta="right">{a.pct}%</Text>
                  </Group>
                </Group>
              ))}
            </Stack>
          </Group>
        )}
      </Stack>
    </Card>
  )
}

export function BreakdownBarsCard({ eyebrow, title, items, emptyText = 'Нет данных' }) {
  const total = (items || []).reduce((s, i) => s + i.value, 0)

  return (
    <Card withBorder radius="md" padding="lg" h="100%">
      <Stack gap="md" h="100%">
        <div>
          {eyebrow && <div className="yd-eyebrow" style={{ marginBottom: 4 }}>{eyebrow}</div>}
          <Text fw={700} size="md">{title}</Text>
        </div>

        {total <= 0 ? (
          <Text size="sm" c="dimmed" py="lg" ta="center">{emptyText}</Text>
        ) : (
          <Stack gap="sm" justify="center" style={{ flex: 1 }}>
            {items.map((item, idx) => {
              const pct = total > 0 ? Math.round((item.value / total) * 100) : 0
              return (
                <Stack key={idx} gap={5}>
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="xs" fw={600}>{item.label}</Text>
                    <Group gap={6} wrap="nowrap">
                      <Text size="xs" fw={700} className="stat-card-value">{item.display ?? item.value}</Text>
                      <Text size="xs" c="dimmed" w={34} ta="right">{pct}%</Text>
                    </Group>
                  </Group>
                  <Progress
                    value={pct}
                    color={item.color || 'teal'}
                    size="sm"
                    radius="xs"
                  />
                </Stack>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}

export function MonthlyBarChartCard({ eyebrow, title, subtitle, data, formatValue = v => String(v) }) {
  const maxVal = Math.max(...(data || []).map(d => d.value), 1)

  return (
    <Card withBorder radius="md" padding="lg">
      <Group justify="space-between" wrap="wrap" gap="xs" mb="md">
        <div>
          {eyebrow && <div className="yd-eyebrow" style={{ marginBottom: 4 }}>{eyebrow}</div>}
          <Text fw={700} size="md">{title}</Text>
        </div>
        {subtitle && <Text size="xs" c="dimmed">{subtitle}</Text>}
      </Group>

      <Box style={{ display: 'grid', gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`, gap: 12, alignItems: 'end', minHeight: 170, paddingTop: 18 }}>
        {data.map((bar, idx) => {
          const pct = maxVal > 0 ? Math.round((bar.value / maxVal) * 100) : 0
          const isCurrent = idx === data.length - 1
          return (
            <Stack key={bar.key} gap={6} align="center" style={{ height: '100%', justifyContent: 'flex-end' }}>
              <Text size="11px" fw={700} c={bar.value > 0 ? (isCurrent ? 'teal' : undefined) : 'dimmed'} className="stat-card-value" ta="center">
                {bar.value > 0 ? formatValue(bar.value) : '0 ₽'}
              </Text>
              <Box
                style={{
                  width: '100%',
                  maxWidth: 52,
                  height: 112,
                  display: 'flex',
                  alignItems: 'flex-end',
                  backgroundColor: 'var(--yd-surface-subtle)',
                  border: '1px solid var(--yd-divider)',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <Box
                  style={{
                    width: '100%',
                    height: bar.value > 0 ? `${Math.max(8, pct)}%` : '0%',
                    backgroundColor: isCurrent ? '#14b8a6' : '#0b6b5f',
                    transition: 'height 260ms ease',
                  }}
                />
              </Box>
              <Text size="xs" c={isCurrent ? undefined : 'dimmed'} fw={isCurrent ? 700 : 500} ta="center">
                {bar.label}
              </Text>
            </Stack>
          )
        })}
      </Box>
    </Card>
  )
}
