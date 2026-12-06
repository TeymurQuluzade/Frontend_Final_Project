import { App as AntdApp, ConfigProvider } from 'antd'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import './index.css'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { store } from './store/store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#4f46e5',
            colorInfo: '#4f46e5',
            borderRadius: 12,
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            colorBgLayout: '#f8fafc',
            wireframe: false,
          },
        }}
      >
        <AntdApp>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </AntdApp>
      </ConfigProvider>
    </Provider>
  </StrictMode>,
)
