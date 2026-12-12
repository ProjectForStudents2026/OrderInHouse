import { ActionIcon, Tooltip } from '@mantine/core'
import { IconSnowflake, IconSnowflakeOff } from '@tabler/icons-react'
import { useApp } from '../context/AppContext.jsx'

export default function SnowToggle() {
  const { snow, setSnow } = useApp()

  return (
    <Tooltip label={snow ? 'Отключить снег' : 'Включить снег'}>
      <ActionIcon
        variant="subtle"
        size="lg"
        color={snow ? 'blue' : 'gray'}
        onClick={() => setSnow(v => !v)}
        aria-label="Переключить снег"
      >
        {snow ? <IconSnowflake size={20} /> : <IconSnowflakeOff size={20} />}
      </ActionIcon>
    </Tooltip>
  )
}
