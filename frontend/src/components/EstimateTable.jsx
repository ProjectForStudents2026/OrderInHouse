import { Table, Text } from '@mantine/core'
import { money } from '../lib/utils.js'

/* Смета: позиция, количество, цена, итог (A2) */
export default function EstimateTable({ items = [] }) {
  const total = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0)

  if (!items.length) {
    return <Text size="sm" c="dimmed">Смета не заполнена</Text>
  }

  return (
    <Table striped withTableBorder>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Позиция</Table.Th>
          <Table.Th ta="right">Кол-во</Table.Th>
          <Table.Th ta="right">Цена</Table.Th>
          <Table.Th ta="right">Итог</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {items.map((it, i) => (
          <Table.Tr key={i}>
            <Table.Td>{it.name || '—'}</Table.Td>
            <Table.Td ta="right">{it.qty}</Table.Td>
            <Table.Td ta="right">{money(it.price)}</Table.Td>
            <Table.Td ta="right">{money((Number(it.qty) || 0) * (Number(it.price) || 0))}</Table.Td>
          </Table.Tr>
        ))}
        <Table.Tr>
          <Table.Td colSpan={3} fw={600}>Итого</Table.Td>
          <Table.Td ta="right" fw={700}>{money(total)}</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  )
}
