import React from "react"
import Router from "next/router"
import ErrorPage from "./_error"

type Props = {
  statusCode?: number
}

export default class ErrorRoute extends React.Component<Props> {
  static getInitialProps({ query }: any) {
    const codeRaw = query?.code
    const code = codeRaw ? parseInt(codeRaw, 10) : 500

    return {
      statusCode: isNaN(code) ? 500 : code
    }
  }

  render() {
    return <ErrorPage statusCode={this.props.statusCode} />
  }
}
