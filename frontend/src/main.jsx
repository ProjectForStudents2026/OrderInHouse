import React from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { Notifications } from '@mantine/notifications'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'

import { theme } from './theme.js'
import { AppProvider } from './context/AppContext.jsx'
import App from './App.jsx'
import Snow from './components/Snow.jsx'
import './styles.css'

function NotificationsHost() {
  const isMobile = useMediaQuery('(max-width: 48em)')
  return (
    <Notifications
      position={isMobile ? 'top-center' : 'top-right'}
      zIndex={5000}
      allowScrollDismiss={false}
    />
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <NotificationsHost />
      <AppProvider>
        <Snow />
        <App />
      </AppProvider>
    </MantineProvider>
  </React.StrictMode>
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
