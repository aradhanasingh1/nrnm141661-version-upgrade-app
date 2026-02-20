import React from "react"
import Router from "next/router"
import CircularProgress from "@material-ui/core/CircularProgress"
import Typography from "@material-ui/core/Typography"

export default function withRole(Wrapped: any, roles: string[]) {
  return class extends React.Component<any, any> {
    state = { loading: true }

    async componentDidMount() {
      try {
        const token =
          typeof window !== "undefined" ? localStorage.getItem("token") : null

        // token itself missing => 401
        if (!token) {
          Router.replace("/401")
          return
        }

        const res = await fetch("/api/profile", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          }
        })

        const data = await res.json()

        if (!res.ok) {
          // If backend returns errorCode
          if (data?.errorCode === "UNAUTHORIZED") {
            Router.push(`/error?code=401&msg=${encodeURIComponent(data.message || "Unauthorized access")}`)
            return
          }

          Router.push(`/error?code=500&msg=${encodeURIComponent(data.message || "Internal server error")}`)
          return
        }

        const role = data.user?.role

        if (!role) {
          Router.push(`/error?code=401&msg=${encodeURIComponent("User does not have a role")}`)
          return
        }

        if (!roles.includes(role)) {
          Router.push(`/error?code=403&msg=${encodeURIComponent("User does not have required role")}`)
          return
        }

        this.setState({ loading: false })
      } catch (err) {
        Router.push(`/error?code=500&msg=${encodeURIComponent(err.message)}`)
      }
    }

    render() {
      if (this.state.loading) {
        return (
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              gap: 14,
              background:
                "radial-gradient(circle at top, #eef2ff 0%, #ffffff 55%, #f8fafc 100%)"
            }}
          >
            <CircularProgress />
            <Typography style={{ fontWeight: 900, color: "#475569" }}>
              Checking access...
            </Typography>
          </div>
        )
      }

      return <Wrapped {...this.props} />
    }
  }
}
