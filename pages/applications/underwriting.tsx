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
  error: string | null
  app: AppDoc | null

  income: string
  expenses: string
  creditScore: string

  snackbarOpen: boolean
  snackbarMsg: string
}

class UnderwritingStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    saving: false,
    error: null,
    app: null,

    income: "",
    expenses: "",
    creditScore: "",

    snackbarOpen: false,
    snackbarMsg: ""
  }

  componentDidMount() {
    this.load()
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
        this.setState({
          loading: false,
          error: data.message || "Failed to load application"
        })
        return
      }

      const app = data.application
      const uw = app?.underwriting || {}

      // ✅ Day 8 - hard stage block
      if (app?.currentStage !== "UNDERWRITING") {
        this.setState({
          loading: false,
          app,
          error: `Stage mismatch: This application is currently in "${app.currentStage}" stage. Underwriting is not allowed now.`,
          income: uw.income != null ? String(uw.income) : "",
          expenses: uw.expenses != null ? String(uw.expenses) : "",
          creditScore: uw.creditScore != null ? String(uw.creditScore) : ""
        })
        return
      }

      this.setState({
        loading: false,
        app,
        error: null,
        income: uw.income != null ? String(uw.income) : "",
        expenses: uw.expenses != null ? String(uw.expenses) : "",
        creditScore: uw.creditScore != null ? String(uw.creditScore) : ""
      })
    } catch (err) {
      this.setState({ loading: false, error: "Network error" })
    }
  }

  showSnack = (msg: string) => {
    this.setState({ snackbarOpen: true, snackbarMsg: msg })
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

    // ✅ Day 8 - if stage mismatch already shown, don't allow action
    if (this.state.error) return

    const err = this.validate()
    if (err) return this.setState({ error: err })

    this.setState({ saving: true, error: null })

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
        // ✅ Day 8 - stage mismatch message support
        const msg =
          data?.errorCode === "STAGE_MISMATCH"
            ? `Stage mismatch: expected "${data.expectedStage}", but current is "${data.currentStage}".`
            : data.message || "Underwriting complete failed"

        this.setState({
          saving: false,
          error: msg
        })
        return
      }

      this.setState({ saving: false, app: data.application })
      this.showSnack("Underwriting completed! Moving to Decision...")

      setTimeout(() => {
        Router.push(`/applications/decision?id=${id}`)
      }, 900)
    } catch (err) {
      this.setState({ saving: false, error: "Network error" })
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

          {/* ✅ Day 8 - stage mismatch UX */}
          {!this.state.loading &&
            this.state.error &&
            this.state.error.toLowerCase().includes("stage mismatch") &&
            this.renderStageMismatchBox(this.state.error)}

          {/* Other errors */}
          {!this.state.loading &&
            this.state.error &&
            !this.state.error.toLowerCase().includes("stage mismatch") && (
              <Typography style={{ color: "red", marginBottom: 12 }}>
                {this.state.error}
              </Typography>
            )}

          {!this.state.loading && app && !this.state.error?.includes("Stage mismatch") && (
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
                  disabled={this.state.saving || !!this.state.error}
                  onClick={this.complete}
                >
                  {this.state.saving ? "Completing..." : "Complete Underwriting"}
                </Button>
              </div>
            </>
          )}
        </Paper>

        <Snackbar
          open={this.state.snackbarOpen}
          message={this.state.snackbarMsg}
          autoHideDuration={2500}
          onClose={() => this.setState({ snackbarOpen: false })}
        />
      </AppLayout>
    )
  }
}

export default withRouter(withRole(UnderwritingStep, ["UNDERWRITER"]))
