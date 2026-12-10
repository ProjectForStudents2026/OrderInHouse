import { createTheme } from '@mantine/core'

/* Единая тема «Ясный Дом»: основной цвет — teal, радиус md */
export const theme = createTheme({
  primaryColor: 'teal',
  primaryShade: 6,
  defaultRadius: 'md',
  fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  headings: { fontWeight: '700' },
  defaultGradient: { from: 'teal', to: 'cyan', deg: 135 },
  cursorType: 'pointer',
  components: {
    Card: {
      defaultProps: { radius: 'lg' }
    },
    Button: {
      defaultProps: { radius: 'md' }
    },
    Paper: {
      defaultProps: { radius: 'lg' }
    }
  }
})
