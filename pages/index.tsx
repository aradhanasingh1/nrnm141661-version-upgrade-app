import React from 'react'
import LoginPage from '../components/Login/LoginPage'
import ErrorBoundary from '../components/ErrorBoundary'

class IndexPage extends React.Component {
  render() {
    return (
      <ErrorBoundary>
        <LoginPage />
      </ErrorBoundary>
    )
  }
}

export default IndexPage
