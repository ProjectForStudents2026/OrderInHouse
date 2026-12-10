import { Select, ActionIcon, Tooltip } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'

/* Переключатель домов в шапке УК */
export default function HouseSwitcher() {
  const { houses, activeHouseId, setActiveHouseId } = useApp()
  const data = houses.map(h => ({ value: String(h.id), label: h.address }))

  return (
    <Select
      data={data}
      value={activeHouseId != null ? String(activeHouseId) : null}
      onChange={v => v && setActiveHouseId(Number(v))}
      placeholder={data.length ? 'Выберите дом' : 'Нет домов'}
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
