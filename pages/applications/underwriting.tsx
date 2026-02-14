import React from "react"
import Router, { withRouter } from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import CircularProgress from "@material-ui/core/CircularProgress"
import Divider from "@material-ui/core/Divider"
import Chip from "@material-ui/core/Chip"

type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  currentStage: StageType
  currentStatus: string
  kyc?: any
}

interface State {
  loading: boolean
  error: string | null
  app: AppDoc | null
}

class UnderwritingStep extends React.Component<any, State> {
  state: State = {
    loading: true,
    error: null,
    app: null
  }

  componentDidMount() {
    this.load()
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true, error: null })

    try {
      const res = await fetch(`/api/applications/${id}`)
      const data = await res.json()

      if (!res.ok) {
        this.setState({
          loading: false,
          error: data.message || "Failed to load application"
        })
        return
      }

      this.setState({
        loading: false,
        app: data.application
      })
    } catch (err) {
      this.setState({ loading: false, error: "Network error" })
    }
  }

  goToCorrectStep = () => {
    const app = this.state.app
    if (!app) return

    const id = app._id

    if (app.currentStage === "INFO") Router.push(`/applications/info?id=${id}`)
    else if (app.currentStage === "KYC")
      Router.push(`/applications/kyc?id=${id}`)
    else if (app.currentStage === "UNDERWRITING")
      Router.push(`/applications/underwriting?id=${id}`)
    else if (app.currentStage === "DECISION")
      Router.push(`/applications/decision?id=${id}`)
  }

  render() {
    const id = this.props.router?.query?.id
    const app = this.state.app
    const kyc = app?.kyc

    const kycFailed =
      kyc?.status === "COMPLETED" && kyc?.verificationResult === "FAILED"

    const stageBlocked = app && app.currentStage !== "UNDERWRITING"

    return (
      <AppLayout title="Underwriting Step">
        <Button onClick={() => Router.push(`/applications/detail?id=${id}`)}>
          ← Back to Detail
        </Button>

        <Paper style={{ padding: 20, marginTop: 16, borderRadius: 12 }}>
          <Typography style={{ fontWeight: 900, fontSize: 18 }}>
            Underwriting Step (Day 6)
          </Typography>

          <Typography style={{ marginTop: 10, color: "#555" }}>
            Application ID: <b>{id}</b>
          </Typography>

          <Divider style={{ marginTop: 14, marginBottom: 14 }} />

          {this.state.loading && (
            <div style={{ padding: 10 }}>
              <CircularProgress />
            </div>
          )}

          {!this.state.loading && this.state.error && (
            <Typography style={{ color: "red", fontWeight: 700 }}>
              {this.state.error}
            </Typography>
          )}

          {!this.state.loading && app && (
            <>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Chip label={`Stage: ${app.currentStage}`} />
                <Chip label={`Status: ${app.currentStatus}`} />
              </div>

              {/* KYC FAILED BLOCK */}
              {kycFailed && (
                <Paper
                  style={{
                    marginTop: 18,
                    padding: 16,
                    borderRadius: 12,
                    background: "#fff4f4",
                    border: "1px solid #ffd6d6"
                  }}
                >
                  <Typography style={{ fontWeight: 900, color: "#b00020" }}>
                    KYC Failed — Application blocked
                  </Typography>

                  <Typography style={{ marginTop: 8, color: "#444" }}>
                    This application cannot move forward to underwriting because
                    KYC verification failed.
                  </Typography>

                  <Typography style={{ marginTop: 10, color: "#666" }}>
                    If you want later, we can add:{" "}
                    <b>admin override / retry KYC</b>.
                  </Typography>

                  <Button
                    style={{ marginTop: 14 }}
                    variant="contained"
                    color="primary"
                    onClick={() => Router.push(`/applications/kyc?id=${id}`)}
                  >
                    Go to KYC
                  </Button>
                </Paper>
              )}

              {/* STAGE BLOCK */}
              {!kycFailed && stageBlocked && (
                <Paper
                  style={{
                    marginTop: 18,
                    padding: 16,
                    borderRadius: 12,
                    background: "#fffdf3",
                    border: "1px solid #ffe7a3"
                  }}
                >
                  <Typography style={{ fontWeight: 900 }}>
                    Underwriting not available yet
                  </Typography>

                  <Typography style={{ marginTop: 8, color: "#555" }}>
                    Your current stage is <b>{app.currentStage}</b>. You must
                    finish previous steps first.
                  </Typography>

                  <Button
                    style={{ marginTop: 14 }}
                    variant="contained"
                    color="primary"
                    onClick={this.goToCorrectStep}
                  >
                    Go to Current Step →
                  </Button>
                </Paper>
              )}

              {/* NORMAL UNDERWRITING CONTENT */}
              {!kycFailed && !stageBlocked && (
                <Paper
                  style={{
                    marginTop: 18,
                    padding: 16,
                    borderRadius: 12,
                    background: "#f7f9fc",
                    border: "1px solid #eef2f7"
                  }}
                >
                  <Typography style={{ fontWeight: 900 }}>
                    Underwriting UI will be built here (Day 6)
                  </Typography>

                  <Typography style={{ marginTop: 10, color: "#666" }}>
                    For now, this confirms:
                    <br />✅ You can only access this page when stage =
                    UNDERWRITING.
                  </Typography>
                </Paper>
              )}
            </>
          )}
        </Paper>
      </AppLayout>
    )
  }
}

export default withRole(withRouter(UnderwritingStep), [
  "USER",
  "UNDERWRITER",
  "ADMIN"
])
