import React from "react"
import Router from "next/router"
import withRole from "../components/withRole"
import AppLayout from "../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import CircularProgress from "@material-ui/core/CircularProgress"
import Chip from "@material-ui/core/Chip"
import Divider from "@material-ui/core/Divider"
import Grid from "@material-ui/core/Grid"
import TextField from "@material-ui/core/TextField"

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface ApplicationDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string

  currentStage: StageType
  currentStatus: string

  createdAt: string
}

interface State {
  loading: boolean
  error: string | null
  applications: ApplicationDoc[]
  search: string
}

class UnderwriterDashboard extends React.Component<any, State> {
  state: State = {
    loading: true,
    error: null,
    applications: [],
    search: ""
  }

  componentDidMount() {
    this.load()
  }

  load = async () => {
    this.setState({ loading: true, error: null })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      // Backend la query support illana kooda paravala
      // Naan frontend la filter panniren
      const res = await fetch("/api/applications", {
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        }
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({
          loading: false,
          error: data.message || "Failed to load applications"
        })
        return
      }

      const apps: ApplicationDoc[] = data.applications || []

      // Only underwriting stage apps
      const onlyUw = apps.filter(a => a.currentStage === "UNDERWRITING")

      this.setState({
        loading: false,
        applications: onlyUw
      })
    } catch (err) {
      this.setState({
        loading: false,
        error: "Network error"
      })
    }
  }

  getStageChipColor = (stage: StageType) => {
    if (stage === "INFO") return "default"
    if (stage === "KYC") return "primary"
    if (stage === "UNDERWRITING") return "secondary"
    if (stage === "DECISION") return "default"
    return "default"
  }

  getStatusChipColor = (status: string) => {
    if (status === "DRAFT") return "default"
    if (status === "IN_PROGRESS") return "primary"
    if (status === "SUBMITTED") return "primary"
    if (status === "APPROVED") return "primary"
    if (status === "REJECTED") return "secondary"
    return "default"
  }

  render() {
    const { loading, error, applications, search } = this.state

    const filtered = applications.filter(a => {
      const text =
        `${a.firstName} ${a.lastName} ${a.email} ${a._id}`.toLowerCase()
      return text.includes(search.trim().toLowerCase())
    })

    return (
      <AppLayout title="Underwriter Dashboard">
        {/* TOP */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 14
          }}
        >
          <Typography style={{ fontWeight: 1000, fontSize: 16 }}>
            Underwriter Panel (Only UNDERWRITING stage)
          </Typography>

          <Button
            variant="outlined"
            onClick={this.load}
            style={{ fontWeight: 900, textTransform: "none" }}
          >
            Refresh
          </Button>
        </div>

        {/* SEARCH */}
        <Paper
          style={{
            padding: 14,
            borderRadius: 14,
            marginBottom: 18,
            border: "1px solid rgba(15,23,42,0.08)"
          }}
        >
          <TextField
            fullWidth
            placeholder="Search by name, email, or application id..."
            value={search}
            onChange={(e: any) => this.setState({ search: e.target.value })}
          />
        </Paper>

        {/* LOADING */}
        {loading && (
          <Paper style={{ padding: 30, textAlign: "center" }}>
            <CircularProgress />
            <Typography style={{ marginTop: 14, color: "#666" }}>
              Loading underwriting applications...
            </Typography>
          </Paper>
        )}

        {/* ERROR */}
        {!loading && error && (
          <Paper style={{ padding: 20 }}>
            <Typography style={{ color: "red", fontWeight: 700 }}>
              {error}
            </Typography>
          </Paper>
        )}

        {/* LIST */}
        {!loading && !error && (
          <div>
            {filtered.length === 0 && (
              <Typography style={{ color: "#64748b" }}>
                No applications currently in UNDERWRITING stage.
              </Typography>
            )}

            {filtered.map(app => {
              return (
                <Paper
                  key={app._id}
                  style={{
                    borderRadius: 18,
                    padding: 16,
                    marginBottom: 14,
                    border: "1px solid rgba(15,23,42,0.08)",
                    boxShadow: "0 14px 30px rgba(15,23,42,0.06)"
                  }}
                >
                  {/* HEADER */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12
                    }}
                  >
                    <div>
                      <Typography style={{ fontWeight: 1000, fontSize: 16 }}>
                        {app.firstName} {app.lastName}
                      </Typography>

                      <Typography style={{ color: "#64748b", marginTop: 4 }}>
                        {app.email} • {app.phone}
                      </Typography>

                      <Typography style={{ color: "#64748b", marginTop: 4 }}>
                        App ID: <b>{app._id}</b>
                      </Typography>
                    </div>

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <Chip
                        label={`Stage: ${app.currentStage}`}
                        color={this.getStageChipColor(app.currentStage)}
                      />
                      <Chip
                        label={`Status: ${app.currentStatus}`}
                        color={this.getStatusChipColor(app.currentStatus)}
                      />
                    </div>
                  </div>

                  <Divider style={{ marginTop: 14, marginBottom: 14 }} />

                  {/* ACTIONS */}
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <Button
                        fullWidth
                        variant="outlined"
                        style={{ fontWeight: 900, textTransform: "none" }}
                        onClick={() =>
                          Router.push(`/applications/detail?id=${app._id}`)
                        }
                      >
                        View Details
                      </Button>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Button
                        fullWidth
                        variant="contained"
                        color="primary"
                        style={{ fontWeight: 900, textTransform: "none" }}
                        onClick={() =>
                          Router.push(`/applications/underwriting?id=${app._id}`)
                        }
                      >
                        Open Underwriting
                      </Button>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Button
                        fullWidth
                        variant="outlined"
                        style={{
                          fontWeight: 900,
                          textTransform: "none",
                          border: "2px dashed rgba(37,99,235,0.4)"
                        }}
                        onClick={() =>
                          Router.push(`/applications/detail?id=${app._id}`)
                        }
                      >
                        View Audit Trail
                      </Button>
                    </Grid>
                  </Grid>

                  <Typography style={{ marginTop: 12, color: "#64748b" }}>
                    Created: {new Date(app.createdAt).toLocaleString()}
                  </Typography>
                </Paper>
              )
            })}
          </div>
        )}
      </AppLayout>
    )
  }
}

export default withRole(UnderwriterDashboard, ["UNDERWRITER"])
