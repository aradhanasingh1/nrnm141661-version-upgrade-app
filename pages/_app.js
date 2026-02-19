import React from 'react'
import CssBaseline from '@material-ui/core/CssBaseline'
import ErrorBoundary from '../components/ErrorBoundary'

export default class MyApp extends React.Component {
  componentDidMount() {
    // Remove server-side injected CSS
    const jssStyles = document.querySelector('#jss-server-side')
    if (jssStyles && jssStyles.parentNode) {
      jssStyles.parentNode.removeChild(jssStyles)
    }
  }

  render() {
    const { Component, pageProps } = this.props
    return (
      <>
      <ErrorBoundary>
        <CssBaseline />
        <Component {...pageProps} />
      </ErrorBoundary>
      </>
    )
  }
}

