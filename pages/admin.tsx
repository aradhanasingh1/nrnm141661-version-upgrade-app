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

interface KycDoc {
  status: "SUBMITTED" | "COMPLETED"
  verificationResult: "VERIFIED" | "FAILED" | null
  submittedAt?: string
  completedAt?: string
}

interface ApplicationDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string

  currentStage: StageType
  currentStatus: string

  kyc?: KycDoc | null

  createdAt: string
}

interface State {
  loading: boolean
  error: string | null
  applications: ApplicationDoc[]
  search: string
  actionLoadingId: string | null
}

class AdminPage extends React.Component<any, State> {
  state: State = {
    loading: true,
    error: null,
    applications: [],
    search: "",
    actionLoadingId: null
  }

  componentDidMount() {
    this.load()
  }

  load = async () => {
    this.setState({ loading: true, error: null })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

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

      this.setState({
        loading: false,
        applications: data.applications || []
      })
    } catch (err) {
      this.setState({
        loading: false,
        error: "Network error"
      })
    }
  }

  // =============================
  // UI Helpers
  // =============================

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

  // =============================
  // Admin Actions
  // =============================

  completeKyc = async (id: string, verified: boolean) => {
    this.setState({ actionLoadingId: id })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}/kyc/complete`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify({ verified })
      })

      const data = await res.json()

      if (!res.ok) {
        alert(data.message || "Failed")
        this.setState({ actionLoadingId: null })
        return
      }

      await this.load()
    } catch (err) {
      alert("Network error")
    }

    this.setState({ actionLoadingId: null })
  }

  retryKyc = async (id: string) => {
    this.setState({ actionLoadingId: id })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}/kyc/retry`, {
        method: "PUT",
        headers: {
          Authorization: token ? `Bearer ${token}` : ""
        }
      })

      const data = await res.json()

      if (!res.ok) {
        alert(data.message || "Failed")
        this.setState({ actionLoadingId: null })
        return
      }

      await this.load()
    } catch (err) {
      alert("Network error")
    }

    this.setState({ actionLoadingId: null })
  }

  // =============================
  // Action Visibility Rules
  // =============================

  canShowApproveReject = (app: ApplicationDoc) => {
    if (app.currentStage !== "KYC") return false
    if (!app.kyc || app.kyc.status !== "SUBMITTED") return false
    if (app.kyc.verificationResult) return false
    if (app.currentStatus === "REJECTED") return false
    return true
  }

  canShowRetry = (app: ApplicationDoc) => {
    if (app.currentStatus !== "REJECTED") return false
    if (!app.kyc) return false
    if (app.kyc.status !== "COMPLETED") return false
    if (app.kyc.verificationResult !== "FAILED") return false
    return true
  }

  // ✅ NEW: Decision shortcut rule
  canShowDecisionButton = (app: ApplicationDoc) => {
    if (app.currentStage !== "DECISION") return false
    if (app.currentStatus === "APPROVED") return false
    if (app.currentStatus === "REJECTED") return false
    return true
  }

  render() {
    const { loading, error, applications, search, actionLoadingId } = this.state

    const filtered = applications.filter(a => {
      const text =
        `${a.firstName} ${a.lastName} ${a.email} ${a._id}`.toLowerCase()
      return text.includes(search.trim().toLowerCase())
    })

    return (
      <AppLayout title="Admin Panel">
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
            All Applications (Admin)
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
              Loading applications...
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
                No applications found.
              </Typography>
            )}

            {filtered.map(app => {
              const showApproveReject = this.canShowApproveReject(app)
              const showRetry = this.canShowRetry(app)
              const showDecisionBtn = this.canShowDecisionButton(app)

              const kycState =
                app.kyc?.status === "SUBMITTED"
                  ? "SUBMITTED"
                  : app.kyc?.status === "COMPLETED" &&
                    app.kyc?.verificationResult === "VERIFIED"
                  ? "VERIFIED"
                  : app.kyc?.status === "COMPLETED" &&
                    app.kyc?.verificationResult === "FAILED"
                  ? "FAILED"
                  : "NOT_SUBMITTED"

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
                      <Chip
                        label={`KYC: ${kycState}`}
                        style={{
                          fontWeight: 900,
                          background:
                            kycState === "VERIFIED"
                              ? "rgba(34,197,94,0.18)"
                              : kycState === "FAILED"
                              ? "rgba(239,68,68,0.18)"
                              : kycState === "SUBMITTED"
                              ? "rgba(37,99,235,0.14)"
                              : "rgba(100,116,139,0.10)"
                        }}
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

                    {/* ✅ NEW: Decision shortcut */}
                    {showDecisionBtn && (
                      <Grid item xs={12} md={4}>
                        <Button
                          fullWidth
                          variant="contained"
                          color="primary"
                          style={{
                            fontWeight: 900,
                            textTransform: "none"
                          }}
                          onClick={() =>
                            Router.push(`/applications/decision?id=${app._id}`)
                          }
                        >
                          Open Decision (Day 7)
                        </Button>
                      </Grid>
                    )}

                    {showApproveReject && (
                      <>
                        <Grid item xs={12} md={4}>
                          <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            disabled={actionLoadingId === app._id}
                            style={{ fontWeight: 900, textTransform: "none" }}
                            onClick={() => this.completeKyc(app._id, true)}
                          >
                            {actionLoadingId === app._id
                              ? "Processing..."
                              : "Approve KYC"}
                          </Button>
                        </Grid>

                        <Grid item xs={12} md={4}>
                          <Button
                            fullWidth
                            variant="contained"
                            color="secondary"
                            disabled={actionLoadingId === app._id}
                            style={{ fontWeight: 900, textTransform: "none" }}
                            onClick={() => this.completeKyc(app._id, false)}
                          >
                            {actionLoadingId === app._id
                              ? "Processing..."
                              : "Reject KYC"}
                          </Button>
                        </Grid>
                      </>
                    )}

                    {showRetry && (
                      <Grid item xs={12} md={4}>
                        <Button
                          fullWidth
                          variant="outlined"
                          disabled={actionLoadingId === app._id}
                          style={{
                            fontWeight: 900,
                            textTransform: "none",
                            border: "2px dashed rgba(124,58,237,0.5)"
                          }}
                          onClick={() => this.retryKyc(app._id)}
                        >
                          {actionLoadingId === app._id
                            ? "Processing..."
                            : "Allow Retry KYC (Admin Override)"}
                        </Button>
                      </Grid>
                    )}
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

export default withRole(AdminPage, ["ADMIN"])
