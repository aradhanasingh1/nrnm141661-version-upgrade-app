import React from 'react'
import FallbackError from './FallbackError'

interface State {
  hasError: boolean
}

class ErrorBoundary extends React.Component<any, State> {
  state: State = {
    hasError: false
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('App Crash:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return <FallbackError message="Application crashed unexpectedly." />
    }

    return this.props.children
  }
}

export default ErrorBoundary
