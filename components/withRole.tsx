import React from "react"
import Router from "next/router"
import CircularProgress from "@material-ui/core/CircularProgress"

export default function withRole(Wrapped: any, roles: string[]) {
  return class extends React.Component<any, any> {
    state = { loading: true }

    async componentDidMount() {
      try {
        const token =
          typeof window !== "undefined" ? localStorage.getItem("token") : null

        const res = await fetch("/api/profile", {
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : ""
          }
        })

        const data = await res.json()

        if (!res.ok) {
          Router.push("/")
          return
        }

        const role = data.user?.role

        if (!roles.includes(role)) {
          Router.push("/")
          return
        }

        this.setState({ loading: false })
      } catch (err) {
        Router.push("/")
      }
    }

    render() {
      if (this.state.loading) {
        return (
          <div style={{ padding: 30, textAlign: "center" }}>
            <CircularProgress />
          </div>
        )
      }

      return <Wrapped {...this.props} />
    }
  }
}
