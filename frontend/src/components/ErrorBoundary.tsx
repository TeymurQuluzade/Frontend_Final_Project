import { Button } from 'antd'
import { RefreshCw, ShieldAlert } from 'lucide-react'
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message,
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error:', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-16 text-white">
          <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-indigo-600/30 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-fuchsia-600/20 blur-3xl" />

          <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-xl">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 shadow-lg shadow-rose-500/25">
              <ShieldAlert size={28} />
            </span>
            <h1 className="mt-5 text-2xl font-bold tracking-tight">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              The page hit an unexpected error. Reloading usually fixes it.
            </p>
            {this.state.message && (
              <p className="mt-3 rounded-xl bg-black/20 px-3 py-2 text-xs text-slate-400">
                {this.state.message}
              </p>
            )}
            <Button
              type="primary"
              size="large"
              icon={<RefreshCw size={16} />}
              onClick={this.handleReload}
              className="!mt-6 !h-11 !rounded-xl !font-bold"
            >
              Reload page
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
