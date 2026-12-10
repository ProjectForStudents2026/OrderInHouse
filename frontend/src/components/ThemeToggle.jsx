import { ActionIcon, Tooltip, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { IconMoon, IconSun } from '@tabler/icons-react'

/* Переключатель светлой и тёмной темы */
export default function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light')
  const dark = computed === 'dark'

  return (
    <Tooltip label={dark ? 'Светлая тема' : 'Тёмная тема'}>
      <ActionIcon
        variant="subtle"
        size="lg"
        onClick={() => setColorScheme(dark ? 'light' : 'dark')}
        aria-label="Переключить тему"
      >
        {dark ? <IconSun size={20} /> : <IconMoon size={20} />}
      </ActionIcon>
    </Tooltip>
  )
}
