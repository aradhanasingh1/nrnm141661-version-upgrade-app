import React from "react"
import Router, { withRouter } from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import CircularProgress from "@material-ui/core/CircularProgress"
import Chip from "@material-ui/core/Chip"
import Divider from "@material-ui/core/Divider"
import Grid from "@material-ui/core/Grid"
import Card from "@material-ui/core/Card"
import CardContent from "@material-ui/core/CardContent"

import Stepper from "@material-ui/core/Stepper"
import Step from "@material-ui/core/Step"
import StepLabel from "@material-ui/core/StepLabel"

type ApplicationType = "INDIVIDUAL" | "BUSINESS"
type ProductType = "ACCOUNT" | "LOAN" | "CARD" | "INSURANCE"
type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

interface ApplicationDoc {
  _id: string

  firstName: string
  lastName: string
  email: string
  phone: string

  applicationType: ApplicationType
  productType: ProductType

  amountRequested: number
  country: string

  currentStage: StageType
  currentStatus: string

  createdAt: string
}

interface State {
  loading: boolean
  error: string | null
  application: ApplicationDoc | null
}

class ApplicationDetail extends React.Component<any, State> {
  state: State = {
    loading: true,
    error: null,
    application: null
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
        application: data.application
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
    if (status === "SUBMITTED") return "primary"
    if (status === "APPROVED") return "primary"
    if (status === "REJECTED") return "secondary"
    return "default"
  }

  getStepperIndex = (stage: StageType): number => {
    if (stage === "INFO") return 0
    if (stage === "KYC") return 1
    if (stage === "UNDERWRITING") return 2
    if (stage === "DECISION") return 3
    return 0
  }

  goToCurrentStep = () => {
    const app = this.state.application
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
    const app = this.state.application
    const steps = ["Info", "KYC", "Underwriting", "Decision"]

    return (
      <AppLayout title="Application Detail">
        {/* TOP BAR */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
            flexWrap: "wrap",
            gap: 12
          }}
        >
          <Button onClick={() => Router.push("/applications")}>← Back</Button>

          {app && (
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
          )}
        </div>

        {/* LOADING */}
        {this.state.loading && (
          <Paper style={{ padding: 30, textAlign: "center" }}>
            <CircularProgress />
            <Typography style={{ marginTop: 14, color: "#666" }}>
              Loading application...
            </Typography>
          </Paper>
        )}

        {/* ERROR */}
        {!this.state.loading && this.state.error && (
          <Paper style={{ padding: 20 }}>
            <Typography style={{ color: "red", fontWeight: 600 }}>
              {this.state.error}
            </Typography>
          </Paper>
        )}

        {/* CONTENT */}
        {!this.state.loading && app && (
          <div>
            {/* SUMMARY */}
            <Card style={{ borderRadius: 12 }}>
              <CardContent>
                <Typography variant="title" style={{ fontWeight: 700 }}>
                  {app.firstName} {app.lastName}
                </Typography>

                <Typography style={{ marginTop: 6, color: "#666" }}>
                  Application ID: <b>{app._id}</b>
                </Typography>

                <Divider style={{ marginTop: 14, marginBottom: 14 }} />

                <Grid container>
                  {/* Applicant Info */}
                  <Grid item xs={12} md={6} style={{ padding: 12 }}>
                    <Typography
                      variant="subheading"
                      style={{ fontWeight: 700, marginBottom: 10 }}
                    >
                      Applicant Info
                    </Typography>

                    <Typography style={{ marginTop: 6 }}>
                      <b>Email:</b> {app.email}
                    </Typography>

                    <Typography style={{ marginTop: 6 }}>
                      <b>Phone:</b> {app.phone}
                    </Typography>

                    <Typography style={{ marginTop: 6 }}>
                      <b>Country:</b> {app.country}
                    </Typography>
                  </Grid>

                  {/* Application Info */}
                  <Grid item xs={12} md={6} style={{ padding: 12 }}>
                    <Typography
                      variant="subheading"
                      style={{ fontWeight: 700, marginBottom: 10 }}
                    >
                      Application Info
                    </Typography>

                    <Typography style={{ marginTop: 6 }}>
                      <b>Application Type:</b> {app.applicationType}
                    </Typography>

                    <Typography style={{ marginTop: 6 }}>
                      <b>Product Type:</b> {app.productType}
                    </Typography>

                    <Typography style={{ marginTop: 6 }}>
                      <b>Amount Requested:</b> {app.amountRequested}
                    </Typography>

                    <Typography style={{ marginTop: 12, color: "#666" }}>
                      Created: {new Date(app.createdAt).toLocaleString()}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* STEPPER */}
            <Paper
              style={{
                marginTop: 18,
                padding: 18,
                borderRadius: 12
              }}
            >
              <Typography variant="title" style={{ fontWeight: 700 }}>
                Application Lifecycle
              </Typography>

              <div style={{ marginTop: 14 }}>
                <Stepper activeStep={this.getStepperIndex(app.currentStage)}>
                  {steps.map(label => (
                    <Step key={label}>
                      <StepLabel>{label}</StepLabel>
                    </Step>
                  ))}
                </Stepper>
              </div>

              <Divider style={{ marginTop: 18, marginBottom: 14 }} />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <Typography style={{ color: "#555" }}>
                  Current stage is <b>{app.currentStage}</b>. Click Continue to
                  proceed.
                </Typography>

                <Button
                  variant="raised"
                  color="primary"
                  onClick={this.goToCurrentStep}
                >
                  Continue →
                </Button>
              </div>
            </Paper>
          </div>
        )}
      </AppLayout>
    )
  }
}

export default withRole(withRouter(ApplicationDetail), [
  "USER",
  "UNDERWRITER",
  "ADMIN"
])
