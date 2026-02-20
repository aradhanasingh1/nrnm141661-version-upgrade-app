import React from "react"
import Router, { withRouter } from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Grid from "@material-ui/core/Grid"
import Divider from "@material-ui/core/Divider"
import CircularProgress from "@material-ui/core/CircularProgress"

import TextField from "@material-ui/core/TextField"
import Snackbar from "@material-ui/core/Snackbar"
import SnackbarContent from "@material-ui/core/SnackbarContent"

import ExpansionPanel from "@material-ui/core/ExpansionPanel"
import ExpansionPanelSummary from "@material-ui/core/ExpansionPanelSummary"
import ExpansionPanelDetails from "@material-ui/core/ExpansionPanelDetails"

import ExpandMoreIcon from "@material-ui/icons/ExpandMore"

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  currentStage: StageType
  currentStatus?: string
  underwriting?: any
  kyc?: any
}

interface State {
  loading: boolean
  saving: boolean
  app: AppDoc | null

  income: string
  expenses: string
  creditScore: string

  stageMismatch: string | null

  snackbarOpen: boolean
  snackbarMsg: string
  snackbarType: "success" | "error" | "warning"
}

class UnderwritingStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    saving: false,
    app: null,

    income: "",
    expenses: "",
    creditScore: "",

    stageMismatch: null,

    snackbarOpen: false,
    snackbarMsg: "",
    snackbarType: "success"
  }

  componentDidMount() {
    this.load()
  }

  showSnack = (
    msg: string,
    type: "success" | "error" | "warning" = "success"
  ) => {
    this.setState({
      snackbarOpen: true,
      snackbarMsg: msg,
      snackbarType: type
    })
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true, stageMismatch: null })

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
        this.setState({ loading: false })
        return this.showSnack(data.message || "Failed to load application", "error")
      }

      const app = data.application
      const uw = app?.underwriting || {}

      // ✅ Day 8 - hard stage block
      if (app?.currentStage !== "UNDERWRITING") {
        const msg = `Stage mismatch: This application is currently in "${app.currentStage}" stage. Underwriting is not allowed now.`

        this.setState({
          loading: false,
          app,
          stageMismatch: msg,
          income: uw.income != null ? String(uw.income) : "",
          expenses: uw.expenses != null ? String(uw.expenses) : "",
          creditScore: uw.creditScore != null ? String(uw.creditScore) : ""
        })

        // ✅ popup also
        this.showSnack(msg, "warning")
        return
      }

      this.setState({
        loading: false,
        app,
        stageMismatch: null,
        income: uw.income != null ? String(uw.income) : "",
        expenses: uw.expenses != null ? String(uw.expenses) : "",
        creditScore: uw.creditScore != null ? String(uw.creditScore) : ""
      })
    } catch (err) {
      this.setState({ loading: false })
      return this.showSnack("Network error", "error")
    }
  }

  validate = () => {
    if (!this.state.income.trim()) return "Income is required"
    if (!this.state.expenses.trim()) return "Expenses is required"
    if (!this.state.creditScore.trim()) return "Credit Score is required"

    const income = Number(this.state.income)
    const expenses = Number(this.state.expenses)
    const creditScore = Number(this.state.creditScore)

    if (isNaN(income) || income < 0) return "Income must be valid"
    if (isNaN(expenses) || expenses < 0) return "Expenses must be valid"
    if (isNaN(creditScore) || creditScore < 300 || creditScore > 900)
      return "Credit score must be 300 - 900"

    return null
  }

  complete = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    // stage mismatch block
    if (this.state.stageMismatch) {
      return this.showSnack("Action not allowed due to stage mismatch", "warning")
    }

    const err = this.validate()
    if (err) return this.showSnack(err, "warning")

    this.setState({ saving: true })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}/underwriting/complete`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify({
          income: Number(this.state.income),
          expenses: Number(this.state.expenses),
          creditScore: Number(this.state.creditScore)
        })
      })

      const data = await res.json()

      if (!res.ok) {
        const msg =
          data?.errorCode === "STAGE_MISMATCH"
            ? `Stage mismatch: expected "${data.expectedStage}", but current is "${data.currentStage}".`
            : data.message || "Underwriting complete failed"

        this.setState({ saving: false })

        // if stage mismatch from backend -> block UI too
        if (data?.errorCode === "STAGE_MISMATCH") {
          this.setState({ stageMismatch: msg })
          this.showSnack(msg, "warning")
          return
        }

        return this.showSnack(msg, "error")
      }

      this.setState({ saving: false, app: data.application })
      this.showSnack("Underwriting completed! Moving to Decision...", "success")

      setTimeout(() => {
        Router.push(`/applications/decision?id=${id}`)
      }, 900)
    } catch (err) {
      this.setState({ saving: false })
      return this.showSnack("Network error", "error")
    }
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
              Router.push(`/applications/detail?id=${this.props.router?.query?.id}`)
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

    return (
      <AppLayout title="Underwriting Step">
        <Button onClick={() => Router.push(`/applications/detail?id=${id}`)}>
          ← Back to Detail
        </Button>

        <Paper style={{ padding: 20, marginTop: 16, borderRadius: 14 }}>
          <Typography style={{ fontWeight: 900, fontSize: 18 }}>
            Underwriting (Day 6)
          </Typography>

          <Typography style={{ marginTop: 8, color: "#666" }}>
            Underwriter enters risk inputs and completes underwriting.
          </Typography>

          <Divider style={{ marginTop: 14, marginBottom: 18 }} />

          {this.state.loading && (
            <div style={{ padding: 20 }}>
              <CircularProgress />
            </div>
          )}

          {/* ✅ Stage mismatch box */}
          {!this.state.loading &&
            this.state.stageMismatch &&
            this.renderStageMismatchBox(this.state.stageMismatch)}

          {/* Main form */}
          {!this.state.loading && app && !this.state.stageMismatch && (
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

              <ExpansionPanel defaultExpanded>
                <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography style={{ fontWeight: 900 }}>
                    Underwriting Inputs
                  </Typography>
                </ExpansionPanelSummary>

                <ExpansionPanelDetails>
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Income *"
                        value={this.state.income}
                        onChange={e => this.setState({ income: e.target.value })}
                        disabled={this.state.saving}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Expenses *"
                        value={this.state.expenses}
                        onChange={e =>
                          this.setState({ expenses: e.target.value })
                        }
                        disabled={this.state.saving}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Credit Score (Mock) *"
                        value={this.state.creditScore}
                        onChange={e =>
                          this.setState({ creditScore: e.target.value })
                        }
                        disabled={this.state.saving}
                      />
                    </Grid>
                  </Grid>
                </ExpansionPanelDetails>
              </ExpansionPanel>

              <Divider style={{ marginTop: 18, marginBottom: 14 }} />

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Button
                  variant="outlined"
                  disabled={this.state.saving}
                  onClick={() => Router.push(`/applications/detail?id=${id}`)}
                >
                  Cancel
                </Button>

                <Button
                  variant="contained"
                  style={{
                    fontWeight: 900,
                    background: "#111",
                    color: "white"
                  }}
                  disabled={this.state.saving}
                  onClick={this.complete}
                >
                  {this.state.saving ? "Completing..." : "Complete Underwriting"}
                </Button>
              </div>
            </>
          )}
        </Paper>

        {/* ✅ TOP RIGHT POPUPS */}
        <Snackbar
          open={this.state.snackbarOpen}
          autoHideDuration={2500}
          onClose={() => this.setState({ snackbarOpen: false })}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <SnackbarContent
            message={this.state.snackbarMsg}
            style={{
              fontWeight: 900,
              background:
                this.state.snackbarType === "success"
                  ? "#2e7d32"
                  : this.state.snackbarType === "warning"
                  ? "#ed6c02"
                  : "#d32f2f"
            }}
          />
        </Snackbar>
      </AppLayout>
    )
  }
}

export default withRouter(withRole(UnderwritingStep, ["UNDERWRITER"]))
