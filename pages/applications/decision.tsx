import React from "react"
import Router, { withRouter } from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Divider from "@material-ui/core/Divider"
import CircularProgress from "@material-ui/core/CircularProgress"

import Snackbar from "@material-ui/core/Snackbar"
import SnackbarContent from "@material-ui/core/SnackbarContent"

import TextField from "@material-ui/core/TextField"

import Dialog from "@material-ui/core/Dialog"
import DialogTitle from "@material-ui/core/DialogTitle"
import DialogContent from "@material-ui/core/DialogContent"
import DialogActions from "@material-ui/core/DialogActions"

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  currentStage: StageType
  currentStatus?: string
  decision?: any
}

interface State {
  loading: boolean
  saving: boolean
  error: string | null
  app: AppDoc | null

  rejectReason: string

  confirmOpen: boolean
  confirmType: "APPROVE" | "REJECT" | null

  snackbarOpen: boolean
  snackbarMsg: string
  snackbarType: "SUCCESS" | "ERROR"
}

class DecisionStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    saving: false,
    error: null,
    app: null,

    rejectReason: "",

    confirmOpen: false,
    confirmType: null,

    snackbarOpen: false,
    snackbarMsg: "",
    snackbarType: "SUCCESS"
  }

  componentDidMount() {
    this.load()
  }

  showSnack = (msg: string, type: "SUCCESS" | "ERROR" = "SUCCESS") => {
    this.setState({
      snackbarOpen: true,
      snackbarMsg: msg,
      snackbarType: type
    })
  }

  closeSnack = () => {
    this.setState({ snackbarOpen: false })
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true, error: null })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        }
      })

      const data = await res.json()

      if (!res.ok) {
        const msg = data.message || "Failed to load application"
        this.setState({ loading: false, error: msg })
        this.showSnack(msg, "ERROR")
        return
      }

      const app = data.application

      // ✅ Day 8 - hard stage block
      if (app?.currentStage !== "DECISION") {
        const msg = `Stage mismatch: This application is currently in "${app.currentStage}" stage. Decision is not allowed now.`
        this.setState({
          loading: false,
          app,
          error: msg
        })
        this.showSnack(msg, "ERROR")
        return
      }

      this.setState({
        loading: false,
        app,
        error: null
      })
    } catch (err) {
      const msg = "Network error"
      this.setState({ loading: false, error: msg })
      this.showSnack(msg, "ERROR")
    }
  }

  openConfirm = (type: "APPROVE" | "REJECT") => {
    this.setState({ confirmOpen: true, confirmType: type })
  }

  closeConfirm = () => {
    this.setState({ confirmOpen: false, confirmType: null })
  }

  approve = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    // ✅ Day 8 - if stage mismatch already shown, don't allow action
    if (this.state.error) {
      this.showSnack("Action blocked due to stage mismatch.", "ERROR")
      return
    }

    this.setState({ saving: true, error: null })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}/decision/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        }
      })

      const data = await res.json()

      if (!res.ok) {
        const msg =
          data?.errorCode === "STAGE_MISMATCH"
            ? `Stage mismatch: expected "${data.expectedStage}", but current is "${data.currentStage}".`
            : data.message || "Approval failed"

        this.setState({ saving: false, error: msg })
        this.showSnack(msg, "ERROR")
        return
      }

      this.setState({ saving: false, app: data.application })
      this.showSnack("Application APPROVED!", "SUCCESS")

      setTimeout(() => {
        Router.push(`/applications/detail?id=${id}`)
      }, 900)
    } catch (err) {
      const msg = "Network error"
      this.setState({ saving: false, error: msg })
      this.showSnack(msg, "ERROR")
    }
  }

  reject = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    // ✅ Day 8 - if stage mismatch already shown, don't allow action
    if (this.state.error) {
      this.showSnack("Action blocked due to stage mismatch.", "ERROR")
      return
    }

    if (!this.state.rejectReason.trim()) {
      const msg = "Reject reason is required"
      this.setState({ error: msg })
      this.showSnack(msg, "ERROR")
      return
    }

    this.setState({ saving: true, error: null })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}/decision/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify({ reason: this.state.rejectReason })
      })

      const data = await res.json()

      if (!res.ok) {
        const msg =
          data?.errorCode === "STAGE_MISMATCH"
            ? `Stage mismatch: expected "${data.expectedStage}", but current is "${data.currentStage}".`
            : data.message || "Reject failed"

        this.setState({ saving: false, error: msg })
        this.showSnack(msg, "ERROR")
        return
      }

      this.setState({ saving: false, app: data.application })
      this.showSnack("Application REJECTED!", "SUCCESS")

      setTimeout(() => {
        Router.push(`/applications/detail?id=${id}`)
      }, 900)
    } catch (err) {
      const msg = "Network error"
      this.setState({ saving: false, error: msg })
      this.showSnack(msg, "ERROR")
    }
  }

  renderFinalStatusBox = (status: string) => {
    if (status === "APPROVED") {
      return (
        <Paper
          style={{
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
            background: "rgba(34,197,94,0.10)",
            border: "1px solid rgba(34,197,94,0.35)"
          }}
        >
          <Typography style={{ fontWeight: 1000, color: "#166534" }}>
            FINAL APPROVED
          </Typography>
          <Typography style={{ marginTop: 6, color: "#14532d" }}>
            This application has been approved.
          </Typography>
        </Paper>
      )
    }

    if (status === "REJECTED") {
      return (
        <Paper
          style={{
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
            background: "rgba(239,68,68,0.10)",
            border: "1px solid rgba(239,68,68,0.35)"
          }}
        >
          <Typography style={{ fontWeight: 1000, color: "#991b1b" }}>
            FINAL REJECTED
          </Typography>
          <Typography style={{ marginTop: 6, color: "#7f1d1d" }}>
            This application has been rejected.
          </Typography>
        </Paper>
      )
    }

    return null
  }

  renderStageMismatchBox = (msg: string) => {
    return (
      <Paper
        style={{
          padding: 14,
          borderRadius: 12,
          marginBottom: 16,
          background: "rgba(245,158,11,0.12)",
          border: "1px solid rgba(245,158,11,0.35)"
        }}
      >
        <Typography style={{ fontWeight: 1000, color: "#92400e" }}>
          Action not allowed
        </Typography>
        <Typography style={{ marginTop: 6, color: "#78350f" }}>{msg}</Typography>

        <div style={{ marginTop: 14 }}>
          <Button
            variant="outlined"
            onClick={() =>
              Router.push(
                `/applications/detail?id=${this.props.router?.query?.id}`
              )
            }
          >
            Go Back to Application
          </Button>
        </div>
      </Paper>
    )
  }

  render() {
    const id = this.props.router?.query?.id
    const app = this.state.app

    const finalApproved = app?.currentStatus === "APPROVED"
    const finalRejected = app?.currentStatus === "REJECTED"

    const stageMismatch =
      !!this.state.error &&
      this.state.error.toLowerCase().includes("stage mismatch")

    return (
      <AppLayout title="Decision Step">
        <Button onClick={() => Router.push(`/applications/detail?id=${id}`)}>
          ← Back to Detail
        </Button>

        <Paper style={{ padding: 20, marginTop: 16, borderRadius: 14 }}>
          <Typography style={{ fontWeight: 900, fontSize: 18 }}>
            Final Decision (Day 7)
          </Typography>

          <Typography style={{ marginTop: 8, color: "#666" }}>
            Admin approves or rejects final decision.
          </Typography>

          <Divider style={{ marginTop: 14, marginBottom: 18 }} />

          {this.state.loading && (
            <div style={{ padding: 20 }}>
              <CircularProgress />
            </div>
          )}

          {/* ✅ Day 8 - stage mismatch UX */}
          {!this.state.loading &&
            stageMismatch &&
            this.renderStageMismatchBox(this.state.error as string)}

          {!this.state.loading && app && !stageMismatch && (
            <>
              <Paper
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "#f7f9fc",
                  border: "1px solid #eef2f7",
                  marginBottom: 18
                }}
              >
                <Typography style={{ fontWeight: 800 }}>
                  Applicant: {app.firstName} {app.lastName}
                </Typography>
                <Typography style={{ color: "#666", marginTop: 4 }}>
                  Email: {app.email}
                </Typography>
              </Paper>

              {/* FINAL STATUS */}
              {app.currentStatus && this.renderFinalStatusBox(app.currentStatus)}

              {/* ACTIONS */}
              {!finalApproved && !finalRejected && (
                <>
                  <TextField
                    fullWidth
                    label="Reject Reason (required if reject)"
                    value={this.state.rejectReason}
                    onChange={e => this.setState({ rejectReason: e.target.value })}
                    style={{ marginBottom: 16 }}
                    disabled={this.state.saving || !!this.state.error}
                  />

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Button
                      color="primary"
                      variant="contained"
                      onClick={() => this.openConfirm("APPROVE")}
                      disabled={this.state.saving || !!this.state.error}
                      style={{ fontWeight: 900 }}
                    >
                      Approve
                    </Button>

                    <Button
                      color="secondary"
                      variant="contained"
                      onClick={() => this.openConfirm("REJECT")}
                      disabled={this.state.saving || !!this.state.error}
                      style={{ fontWeight: 900 }}
                    >
                      Reject
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </Paper>

        {/* CONFIRM DIALOG */}
        <Dialog open={this.state.confirmOpen} onClose={this.closeConfirm}>
          <DialogTitle>Confirm</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to{" "}
              <b>{this.state.confirmType === "APPROVE" ? "APPROVE" : "REJECT"}</b>{" "}
              this application?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={this.closeConfirm} disabled={this.state.saving}>
              Cancel
            </Button>

            <Button
              onClick={async () => {
                const t = this.state.confirmType
                this.closeConfirm()
                if (t === "APPROVE") await this.approve()
                if (t === "REJECT") await this.reject()
              }}
              disabled={this.state.saving}
              style={{
                fontWeight: 900,
                background: "#111",
                color: "white"
              }}
            >
              Confirm
            </Button>
          </DialogActions>
        </Dialog>

        {/* ✅ RIGHT TOP POP */}
        <Snackbar
          open={this.state.snackbarOpen}
          autoHideDuration={2600}
          onClose={this.closeSnack}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <SnackbarContent
            style={{
              background:
                this.state.snackbarType === "SUCCESS" ? "#16a34a" : "#dc2626",
              fontWeight: 800
            }}
            message={this.state.snackbarMsg}
          />
        </Snackbar>
      </AppLayout>
    )
  }
}

export default withRouter(withRole(DecisionStep, ["ADMIN"]))
