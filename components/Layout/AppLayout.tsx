import React from "react"
import Router from "next/router"

import AppBar from "@material-ui/core/AppBar"
import Toolbar from "@material-ui/core/Toolbar"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Paper from "@material-ui/core/Paper"
import Divider from "@material-ui/core/Divider"
import CircularProgress from "@material-ui/core/CircularProgress"

type RoleType = "USER" | "UNDERWRITER" | "ADMIN" | "APPROVER"

interface ProfileDoc {
  _id: string
  email: string
  role: RoleType
}

interface Props {
  title?: string
  children: React.ReactNode
}

interface State {
  profileLoading: boolean
  profile: ProfileDoc | null
}

class AppLayout extends React.Component<Props, State> {
  state: State = {
    profileLoading: true,
    profile: null
  }

  componentDidMount() {
    this.loadProfile()
  }

  loadProfile = async () => {
    try {
      const res = await fetch("/api/profile")
      const data = await res.json()

      if (!res.ok) {
        this.setState({ profileLoading: false, profile: null })
        return
      }

      this.setState({
        profileLoading: false,
        profile: data.user
      })
    } catch (err) {
      this.setState({ profileLoading: false, profile: null })
    }
  }

  logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" })
    } catch (err) {}

    Router.push("/")
  }

  go = (path: string) => Router.push(path)

  renderNavButtons = (role: RoleType | null) => {
    // No profile yet → show nothing
    if (!role) return null

    // USER
    if (role === "USER") {
      return (
        <>
          <NavButton label="Dashboard" onClick={() => this.go("/dashboard")} />
          <div style={{ width: 12 }} />
          <NavButton
            label="Applications"
            onClick={() => this.go("/applications")}
          />
        </>
      )
    }

    // UNDERWRITER
    if (role === "UNDERWRITER") {
      return (
        <>
          <NavButton label="Dashboard" onClick={() => this.go("/dashboard")} />
          <div style={{ width: 12 }} />
          <NavButton
            label="Applications"
            onClick={() => this.go("/applications")}
          />
          <div style={{ width: 12 }} />
          <NavButton
            label="Underwriter"
            onClick={() => this.go("/underwriter")}
          />
        </>
      )
    }

    // APPROVER (you have approver backend in routes)
    if (role === "APPROVER") {
      return (
        <>
          <NavButton label="Dashboard" onClick={() => this.go("/dashboard")} />
          <div style={{ width: 12 }} />
          <NavButton
            label="Applications"
            onClick={() => this.go("/applications")}
          />
          <div style={{ width: 12 }} />
          <NavButton label="Approver" onClick={() => this.go("/approver")} />
        </>
      )
    }

    // ADMIN
    if (role === "ADMIN") {
      return (
        <>
          <NavButton label="Dashboard" onClick={() => this.go("/dashboard")} />
          <div style={{ width: 12 }} />
          <NavButton
            label="Applications"
            onClick={() => this.go("/applications")}
          />
          <div style={{ width: 12 }} />
          <NavButton label="Admin Panel" onClick={() => this.go("/admin")} />
        </>
      )
    }

    return null
  }

  render() {
    const role = this.state.profile?.role || null

    return (
      <div style={{ minHeight: "100vh", background: "#f4f6fb" }}>
        {/* TOP BAR */}
        <AppBar
          position="static"
          elevation={0}
          style={{
            background: "rgba(255,255,255,0.85)",
            backdropFilter: "blur(14px)",
            borderBottom: "1px solid rgba(15,23,42,0.08)"
          }}
        >
          <Toolbar
            style={{
              position: "relative",
              minHeight: 70,
              paddingLeft: 22,
              paddingRight: 22
            }}
          >
            {/* LEFT SIDE (buttons) */}
            <div
              style={{
                position: "absolute",
                left: 22,
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center"
              }}
            >
              {this.state.profileLoading ? (
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <CircularProgress size={18} />
                  <Typography style={{ color: "#334155", fontWeight: 700 }}>
                    Loading...
                  </Typography>
                </div>
              ) : (
                this.renderNavButtons(role)
              )}
            </div>

            {/* CENTER TITLE */}
            <div style={{ width: "100%", textAlign: "center" }}>
              <Typography
                style={{
                  fontWeight: 1000,
                  letterSpacing: 0.2,
                  color: "#0f172a",
                  fontSize: 25
                }}
              >
                MVSI Onboarding App
              </Typography>

              {/* small role label */}
              {!this.state.profileLoading && role && (
                <Typography
                  style={{
                    marginTop: 2,
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#475569"
                  }}
                >
                  Logged in as: {role}
                </Typography>
              )}
            </div>

            {/* RIGHT SIDE (logout) */}
            <div
              style={{
                position: "absolute",
                right: 22,
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center",
                gap: 12
              }}
            >
              {/* Email display */}
              {!this.state.profileLoading && this.state.profile?.email && (
                <Typography style={{ fontWeight: 800, color: "#0f172a" }}>
                  {this.state.profile.email}
                </Typography>
              )}

              <Button
                onClick={this.logout}
                style={{
                  fontWeight: 900,
                  borderRadius: 12,
                  paddingLeft: 18,
                  paddingRight: 18,
                  color: "#fff",
                  background: "linear-gradient(90deg, #2563eb, #7c3aed)",
                  textTransform: "none",
                  border: "1px solid rgba(255,255,255,0.25)",
                  boxShadow:
                    "0 8px 0 rgba(15,23,42,0.22), 0 16px 28px rgba(37,99,235,0.22)",
                  transition: "all 0.15s ease"
                }}
                onMouseDown={(e: any) => {
                  e.currentTarget.style.transform = "translateY(4px)"
                  e.currentTarget.style.boxShadow =
                    "0 4px 0 rgba(15,23,42,0.22), 0 10px 18px rgba(37,99,235,0.18)"
                }}
                onMouseUp={(e: any) => {
                  e.currentTarget.style.transform = "translateY(0px)"
                  e.currentTarget.style.boxShadow =
                    "0 8px 0 rgba(15,23,42,0.22), 0 16px 28px rgba(37,99,235,0.22)"
                }}
                onMouseLeave={(e: any) => {
                  e.currentTarget.style.transform = "translateY(0px)"
                  e.currentTarget.style.boxShadow =
                    "0 8px 0 rgba(15,23,42,0.22), 0 16px 28px rgba(37,99,235,0.22)"
                }}
              >
                Logout
              </Button>
            </div>
          </Toolbar>
        </AppBar>

        {/* BODY */}
        <div
          style={{
            maxWidth: 1400,
            margin: "0 auto",
            padding: 22
          }}
        >
          {/* PAGE TITLE */}
          {this.props.title && (
            <Typography
              style={{
                fontWeight: 1000,
                fontSize: 22,
                color: "#0f172a",
                marginBottom: 14
              }}
            >
              {this.props.title}
            </Typography>
          )}

          <Divider style={{ marginBottom: 18, opacity: 0.2 }} />

          {/* MAIN CONTENT */}
          <Paper
            style={{
              borderRadius: 18,
              padding: 18,
              background: "#ffffff",
              border: "1px solid rgba(15,23,42,0.08)",
              boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
              color: "#0f172a"
            }}
          >
            {this.props.children}
          </Paper>
        </div>
      </div>
    )
  }
}

function NavButton(props: { label: string; onClick: any }) {
  return (
    <Button
      onClick={props.onClick}
      style={{
        fontWeight: 900,
        borderRadius: 12,
        paddingLeft: 18,
        paddingRight: 18,
        textTransform: "none",
        background: "linear-gradient(180deg, #ffffff, #f1f5f9)",
        color: "#0f172a",
        boxShadow:
          "0 8px 0 rgba(15,23,42,0.18), 0 14px 26px rgba(15,23,42,0.12)",
        border: "1px solid rgba(15,23,42,0.12)",
        transition: "all 0.15s ease"
      }}
      onMouseDown={(e: any) => {
        e.currentTarget.style.transform = "translateY(4px)"
        e.currentTarget.style.boxShadow =
          "0 4px 0 rgba(15,23,42,0.18), 0 10px 20px rgba(15,23,42,0.10)"
      }}
      onMouseUp={(e: any) => {
        e.currentTarget.style.transform = "translateY(0px)"
        e.currentTarget.style.boxShadow =
          "0 8px 0 rgba(15,23,42,0.18), 0 14px 26px rgba(15,23,42,0.12)"
      }}
      onMouseLeave={(e: any) => {
        e.currentTarget.style.transform = "translateY(0px)"
        e.currentTarget.style.boxShadow =
          "0 8px 0 rgba(15,23,42,0.18), 0 14px 26px rgba(15,23,42,0.12)"
      }}
    >
      {props.label}
    </Button>
  )
}

export default AppLayout
