import { Select, ActionIcon, Tooltip } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'

/* Переключатель домов в шапке УК */
export default function HouseSwitcher() {
  const { db, activeHouseId, setActiveHouseId } = useApp()
  const data = db.houses.map(h => ({ value: h.id, label: h.address }))

  return (
    <Select
      data={data}
      value={activeHouseId}
      onChange={v => v && setActiveHouseId(v)}
      allowDeselect={false}
      size="sm"
      w={210}
      visibleFrom="sm"
      checkIconPosition="right"
      aria-label="Активный дом"
    />
  )
}

/* Кнопка «Добавить дом» */
export function AddHouseButton({ onAdd }) {
  return (
    <Tooltip label="Добавить дом">
      <ActionIcon variant="light" size="lg" onClick={onAdd} aria-label="Добавить дом">
        <IconPlus size={18} />
      </ActionIcon>
    </Tooltip>
  )
}
