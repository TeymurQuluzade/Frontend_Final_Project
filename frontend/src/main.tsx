import { App as AntdApp, ConfigProvider, theme as antdTheme } from 'antd'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import './index.css'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { store } from './store/store'

const ThemedApp = () => {
  const { isDark } = useTheme()

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: '#c2410c',
          colorInfo: '#c2410c',
          borderRadius: 12,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          colorBgLayout: isDark ? '#020617' : '#faf8f5',
          colorBgContainer: isDark ? '#0f172a' : '#ffffff',
          colorBgElevated: isDark ? '#1e293b' : '#ffffff',
          colorBorder: isDark ? '#334155' : '#e7e2da',
          colorBorderSecondary: isDark ? '#1e293b' : '#f1f5f9',
        },
      }}
    >
      <AntdApp component={false}>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </AntdApp>
    </ConfigProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
)
