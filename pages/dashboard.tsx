import React from "react"
import withRole from "../components/withRole"
import AppLayout from "../components/Layout/AppLayout"

import Grid from "@material-ui/core/Grid"
import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import CircularProgress from "@material-ui/core/CircularProgress"
import Divider from "@material-ui/core/Divider"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  currentStage: string
  currentStatus: string
  createdAt: string
}

interface State {
  loading: boolean
  apps: AppDoc[]
  error: string | null
}

class DashboardPage extends React.Component<{}, State> {
  state: State = {
    loading: true,
    apps: [],
    error: null
  }

  componentDidMount() {
    this.load()
  }

  load = async () => {
    this.setState({ loading: true, error: null })

    try {
      const res = await fetch("/api/applications")
      const data = await res.json()

      if (!res.ok) {
        this.setState({
          loading: false,
          error: data.message || "Failed to load"
        })
        return
      }

      this.setState({
        loading: false,
        apps: data.applications || []
      })
    } catch (err) {
      this.setState({
        loading: false,
        error: "Network error"
      })
    }
  }

  countByStatus = (status: string) => {
    return this.state.apps.filter(a => a.currentStatus === status).length
  }

  countByStage = (stage: string) => {
    return this.state.apps.filter(a => a.currentStage === stage).length
  }

  render() {
    const { loading, error, apps } = this.state

    const recent = [...apps]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 5)

    return (
      <AppLayout title="Dashboard">
        {loading && (
          <div style={{ padding: 20 }}>
            <CircularProgress />
            <Typography style={{ marginTop: 12, color: "#64748b" }}>
              Loading dashboard...
            </Typography>
          </div>
        )}

        {!loading && error && (
          <Typography style={{ color: "#dc2626", fontWeight: 900 }}>
            {error}
          </Typography>
        )}

        {!loading && !error && (
          <div>
            {/* STAT CARDS */}
            <Grid spacing={3} container>
              <Grid item xs={12} md={3}>
                <StatCard
                  title="Total Applications"
                  value={apps.length}
                  variant="primary"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <StatCard
                  title="Submitted"
                  value={this.countByStatus("SUBMITTED")}
                  variant="blue"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <StatCard
                  title="Approved"
                  value={this.countByStatus("APPROVED")}
                  variant="green"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <StatCard
                  title="Rejected"
                  value={this.countByStatus("REJECTED")}
                  variant="red"
                />
              </Grid>
            </Grid>

            {/* STAGE OVERVIEW */}
            <div style={{ marginTop: 26 }}>
              <Typography
                style={{
                  fontWeight: 1000,
                  fontSize: 16,
                  color: "#0f172a"
                }}
              >
                Stage Overview
              </Typography>

              <Divider
                style={{ marginTop: 12, marginBottom: 14, opacity: 0.2 }}
              />

              <Grid spacing={3} container>
                <Grid item xs={12} md={3}>
                  <StageCard title="INFO" value={this.countByStage("INFO")} />
                </Grid>
                <Grid item xs={12} md={3}>
                  <StageCard title="KYC" value={this.countByStage("KYC")} />
                </Grid>
                <Grid item xs={12} md={3}>
                  <StageCard
                    title="UNDERWRITING"
                    value={this.countByStage("UNDERWRITING")}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <StageCard
                    title="DECISION"
                    value={this.countByStage("DECISION")}
                  />
                </Grid>
              </Grid>
            </div>

            {/* RECENT */}
            <div style={{ marginTop: 26 }}>
              <Typography
                style={{
                  fontWeight: 1000,
                  fontSize: 16,
                  color: "#0f172a"
                }}
              >
                Recent Applications
              </Typography>

              <Divider
                style={{ marginTop: 12, marginBottom: 14, opacity: 0.2 }}
              />

              {recent.length === 0 && (
                <Typography style={{ color: "#64748b" }}>
                  No applications yet.
                </Typography>
              )}

              {recent.map(app => (
                <Paper
                  key={app._id}
                  style={{
                    borderRadius: 16,
                    padding: 14,
                    marginBottom: 12,
                    background: "#ffffff",
                    border: "1px solid rgba(15,23,42,0.08)",
                    boxShadow: "0 10px 22px rgba(15,23,42,0.06)"
                  }}
                >
                  <Typography style={{ fontWeight: 1000, color: "#0f172a" }}>
                    {app.firstName} {app.lastName}
                  </Typography>

                  <Typography style={{ color: "#475569", marginTop: 6 }}>
                    Stage: <b>{app.currentStage}</b> • Status:{" "}
                    <b>{app.currentStatus}</b>
                  </Typography>

                  <Typography style={{ color: "#64748b", marginTop: 6 }}>
                    Created: {new Date(app.createdAt).toLocaleString()}
                  </Typography>
                </Paper>
              ))}
            </div>
          </div>
        )}
      </AppLayout>
    )
  }
}

/* =======================
   CARD COMPONENTS
======================= */

function StatCard({
  title,
  value,
  variant
}: {
  title: string
  value: number
  variant: "primary" | "blue" | "green" | "red"
}) {
  const style = getStatStyle(variant)

  return (
    <Paper
      style={{
        borderRadius: 18,
        padding: 18,
        background: style.bg,
        border: style.border,
        boxShadow: "0 18px 38px rgba(15,23,42,0.08)",
        marginRight: 10
      }}
    >
      <Typography style={{ color: style.label, fontWeight: 900 }}>
        {title}
      </Typography>

      <Typography
        style={{
          fontSize: 30,
          fontWeight: 1100,
          marginTop: 10,
          color: style.value
        }}
      >
        {value}
      </Typography>
    </Paper>
  )
}

function getStatStyle(variant: string) {
  if (variant === "green") {
    return {
      bg: "linear-gradient(135deg, rgba(34,197,94,0.14), rgba(255,255,255,1))",
      border: "1px solid rgba(34,197,94,0.20)",
      label: "#166534",
      value: "#14532d"
    }
  }

  if (variant === "red") {
    return {
      bg: "linear-gradient(135deg, rgba(239,68,68,0.14), rgba(255,255,255,1))",
      border: "1px solid rgba(239,68,68,0.20)",
      label: "#991b1b",
      value: "#7f1d1d"
    }
  }

  if (variant === "blue") {
    return {
      bg: "linear-gradient(135deg, rgba(37,99,235,0.14), rgba(255,255,255,1))",
      border: "1px solid rgba(37,99,235,0.20)",
      label: "#1e40af",
      value: "#1e3a8a"
    }
  }

  // primary (blue-purple)
  return {
    bg: "linear-gradient(135deg, rgba(37,99,235,0.16), rgba(124,58,237,0.10), rgba(255,255,255,1))",
    border: "1px solid rgba(37,99,235,0.18)",
    label: "#1e293b",
    value: "#0f172a"
  }
}

function StageCard({ title, value }: { title: string; value: number }) {
  return (
    <Paper
      style={{
        borderRadius: 18,
        padding: 18,
        background: "#ffffff",
        border: "1px solid rgba(15,23,42,0.08)",
        boxShadow: "0 18px 38px rgba(15,23,42,0.06)",
        marginRight: 10
      }}
    >
      <Typography style={{ color: "#334155", fontWeight: 1000 }}>
        {title}
      </Typography>

      <Typography style={{ fontSize: 28, fontWeight: 1100, marginTop: 10 }}>
        {value}
      </Typography>

      <Typography style={{ marginTop: 6, color: "#64748b", fontSize: 13 }}>
        Applications currently in {title}
      </Typography>
    </Paper>
  )
}

export default withRole(DashboardPage, ["USER", "UNDERWRITER", "ADMIN"])
