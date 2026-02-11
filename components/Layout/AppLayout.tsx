import React from "react"
import Router from "next/router"

import AppBar from "@material-ui/core/AppBar"
import Toolbar from "@material-ui/core/Toolbar"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Paper from "@material-ui/core/Paper"
import Divider from "@material-ui/core/Divider"

interface Props {
  title?: string
  children: React.ReactNode
}

class AppLayout extends React.Component<Props> {
  logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" })
    } catch (err) {}

    Router.push("/")
  }

  go = (path: string) => Router.push(path)

  render() {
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
              <NavButton label="Dashboard" onClick={() => this.go("/dashboard")} />
              <div style={{ width: 12 }} />
              <NavButton label="Applications" onClick={() => this.go("/applications")} />
            </div>

            {/* CENTER TITLE */}
            <div
              style={{
                width: "100%",
                textAlign: "center"
              }}
            >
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
            </div>

            {/* RIGHT SIDE (logout) */}
            <div
              style={{
                position: "absolute",
                right: 22,
                top: "50%",
                transform: "translateY(-50%)"
              }}
            >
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

                  // 3D effect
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

        // 3D effect
        boxShadow:
          "0 8px 0 rgba(15,23,42,0.18), 0 14px 26px rgba(15,23,42,0.12)",
        border: "1px solid rgba(15,23,42,0.12)",

        // smooth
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
