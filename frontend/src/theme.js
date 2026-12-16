import { createTheme } from '@mantine/core'

export const theme = createTheme({
  primaryColor: 'teal',
  primaryShade: { light: 7, dark: 5 },
  defaultRadius: 'sm',
  fontFamily: '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  headings: {
    fontFamily: '"Tektur", "Montserrat", system-ui, sans-serif',
    fontWeight: '600',
  },
  defaultGradient: { from: 'teal.7', to: 'teal.5', deg: 135 },
  cursorType: 'pointer',
  components: {
    Card: {
      defaultProps: { radius: 'md' },
    },
    Paper: {
      defaultProps: { radius: 'md' },
    },
    Modal: {
      defaultProps: { radius: 'md', overlayProps: { blur: 4, backgroundOpacity: 0.5 } },
    },
    Button: {
      defaultProps: { radius: 'sm' },
    },
    TextInput: {
      defaultProps: { radius: 'sm' },
    },
    PasswordInput: {
      defaultProps: { radius: 'sm' },
    },
    NumberInput: {
      defaultProps: { radius: 'sm' },
    },
    Select: {
      defaultProps: { radius: 'sm' },
    },
    Textarea: {
      defaultProps: { radius: 'sm' },
    },
    Badge: {
      defaultProps: { radius: 'xs' },
    },
  },
})
