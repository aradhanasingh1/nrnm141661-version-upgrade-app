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

import Snackbar from "@material-ui/core/Snackbar"

type ApplicationType = "INDIVIDUAL" | "BUSINESS"
type ProductType = "ACCOUNT" | "LOAN" | "CARD" | "INSURANCE"
type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"

type RoleType = "USER" | "UNDERWRITER" | "ADMIN" | "APPROVER" | null

interface HistoryEvent {
  type: string
  message?: string | null

  actorRole: string
  actorId: string

  fromStage?: string | null
  toStage?: string | null

  fromStatus?: string | null
  toStatus?: string | null

  createdAt: string
}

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

  info?: any
  kyc?: any
  underwriting?: any
  decision?: any

  history?: HistoryEvent[]
}

interface State {
  loading: boolean
  application: ApplicationDoc | null

  roleLoading: boolean
  role: RoleType

  snackbarOpen: boolean
  snackbarMsg: string
  snackbarType: "success" | "info" | "warning" | "error"
}

/**
 * Helpers
 */
const safe = (v: any) => {
  if (v === undefined || v === null || v === "") return "-"
  return String(v)
}

const formatMoney = (v: any) => {
  const n = Number(v || 0)
  return "₹ " + n.toLocaleString("en-IN")
}

const formatDateTime = (v: any) => {
  if (!v) return "-"
  try {
    return new Date(v).toLocaleString()
  } catch (e) {
    return "-"
  }
}

const maskAadhaar = (value?: string | null) => {
  if (!value) return "-"
  const v = String(value).replace(/\s/g, "")
  if (v.length < 8) return "****"
  return "XXXX-XXXX-" + v.slice(-4)
}

const maskPan = (value?: string | null) => {
  if (!value) return "-"
  const v = String(value).trim().toUpperCase()
  if (v.length < 4) return "****"
  return v.slice(0, 2) + "XXXX" + v.slice(-2)
}

class ApplicationDetail extends React.Component<any, State> {
  state: State = {
    loading: true,
    application: null,

    roleLoading: true,
    role: null,

    snackbarOpen: false,
    snackbarMsg: "",
    snackbarType: "info"
  }

  componentDidMount() {
    this.loadProfile()
    this.load()
  }

  showSnack = (
    msg: string,
    type: "success" | "info" | "warning" | "error" = "info"
  ) => {
    this.setState({
      snackbarOpen: true,
      snackbarMsg: msg,
      snackbarType: type
    })
  }

  loadProfile = async () => {
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch("/api/profile", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        }
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({ roleLoading: false, role: null })
        return
      }

      this.setState({
        roleLoading: false,
        role: (data.user?.role as RoleType) || null
      })
    } catch (err) {
      this.setState({ roleLoading: false, role: null })
    }
  }

  load = async () => {
    const id = this.props.router?.query?.id
    if (!id) return

    this.setState({ loading: true })

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null

      const res = await fetch(`/api/applications/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        }
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({
          loading: false,
          application: null
        })
        this.showSnack(data.message || "Failed to load application", "error")
        return
      }

      this.setState({
        loading: false,
        application: data.application
      })
    } catch (err) {
      this.setState({
        loading: false,
        application: null
      })
      this.showSnack("Network error. Please try again.", "error")
    }
  }

  canContinue = () => {
    const app = this.state.application
    const role = this.state.role

    if (!app) return false
    if (!role) return false

    if (role === "USER") {
      return app.currentStage === "INFO" || app.currentStage === "KYC"
    }

    if (role === "UNDERWRITER") {
      return app.currentStage === "UNDERWRITING"
    }

    if (role === "ADMIN") {
      return app.currentStage === "DECISION"
    }

    return false
  }

  getContinueMessage = () => {
    const app = this.state.application
    const role = this.state.role

    if (!app) return ""
    if (!role) return "Unable to verify role. Please re-login."

    if (role === "USER") {
      if (app.currentStage === "UNDERWRITING")
        return "Underwriting is in progress. Please wait for the Underwriter."
      if (app.currentStage === "DECISION") {
        if (app.currentStatus === "APPROVED")
          return "Congratulations! Your application is approved. Please wait for further instructions from the Admin."
        if (app.currentStatus === "REJECTED")
          return "We regret to inform you that your application has been rejected. For more details, please contact support."
        return "Final decision is pending. Please wait for the Admin."
      }
    }

    if (role === "UNDERWRITER") {
      if (app.currentStage === "INFO" || app.currentStage === "KYC")
        return "Applicant must complete previous steps before underwriting."
      if (app.currentStage === "DECISION")
        return "Underwriting is completed. Waiting for Admin decision."
    }

    if (role === "ADMIN") {
      if (app.currentStage === "INFO" || app.currentStage === "KYC")
        return "Applicant must complete previous steps."
      if (app.currentStage === "UNDERWRITING")
        return "Waiting for Underwriter to complete underwriting."
    }

    return "You cannot proceed for this stage."
  }

  getStageChipColor = (stage: StageType) => {
    if (stage === "INFO") return "default"
    if (stage === "KYC") return "primary"
    if (stage === "UNDERWRITING") return "secondary"
    if (stage === "DECISION") return "default"
    return "default"
  }

  getStatusColor = () => {
    const app = this.state.application
    if (!app) return "#6b7280"
    return app.currentStatus === "APPROVED"
      ? "#22c55e"
      : app.currentStatus === "IN_PROGRESS"
      ? "#3b82f6"
      : app.currentStatus === "REJECTED"
      ? "#ef4444"
      : "#6b7280"
  }

  getStatusChipColor = (status: string) => {
    if (status === "DRAFT") return "default"
    if (status === "IN_PROGRESS") return "primary"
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

  getStageByIndex = (idx: number): StageType => {
    if (idx === 0) return "INFO"
    if (idx === 1) return "KYC"
    if (idx === 2) return "UNDERWRITING"
    return "DECISION"
  }

  goToStage = (stage: StageType) => {
    const app = this.state.application
    if (!app) return

    const id = app._id

    if (stage === "INFO") Router.push(`/applications/info?id=${id}`)
    else if (stage === "KYC") Router.push(`/applications/kyc?id=${id}`)
    else if (stage === "UNDERWRITING")
      Router.push(`/applications/underwriting?id=${id}`)
    else if (stage === "DECISION")
      Router.push(`/applications/decision?id=${id}`)
  }

  isStepClickable = (stepIndex: number) => {
    const app = this.state.application
    if (!app) return false

    if (this.state.roleLoading) return false

    const activeIndex = this.getStepperIndex(app.currentStage)

    if (stepIndex > activeIndex) return false

    const stage = this.getStageByIndex(stepIndex)

    const role = this.state.role
    if (!role) return false

    if (role === "USER") return stage === "INFO" || stage === "KYC"
    if (role === "UNDERWRITER") return stage === "UNDERWRITING"
    if (role === "ADMIN") return stage === "DECISION"

    return false
  }

  goToCurrentStep = () => {
    const app = this.state.application
    if (!app) return

    if (!this.canContinue()) return

    this.goToStage(app.currentStage)
  }

  renderHistoryRow = (h: HistoryEvent, idx: number) => {
    const when = h.createdAt ? new Date(h.createdAt).toLocaleString() : "N/A"

    return (
      <div key={idx} style={{ padding: "12px 0" }}>
        <Typography style={{ fontWeight: 700 }}>
          {h.type || h.message}
        </Typography>

        <Typography style={{ color: "#666", marginTop: 4 }}>
          {when} • {h.actorRole}
        </Typography>

        {(h.fromStage || h.toStage || h.fromStatus || h.toStatus) && (
          <Typography style={{ color: "#555", marginTop: 6 }}>
            {h.fromStage && h.toStage && (
              <>
                Stage: <b>{h.fromStage}</b> → <b>{h.toStage}</b>{" "}
              </>
            )}
            {h.fromStatus && h.toStatus && (
              <>
                • Status: <b>{h.fromStatus}</b> → <b>{h.toStatus}</b>
              </>
            )}
          </Typography>
        )}

        <Divider style={{ marginTop: 12 }} />
      </div>
    )
  }

  renderLoadingUI = () => {
    return (
      <div>
        <Paper
          style={{
            padding: 22,
            borderRadius: 14,
            textAlign: "center"
          }}
        >
          <CircularProgress />
          <Typography style={{ marginTop: 14, color: "#666", fontWeight: 700 }}>
            Loading application details...
          </Typography>

          <Typography style={{ marginTop: 6, color: "#888" }}>
            Please wait while we fetch the latest data.
          </Typography>
        </Paper>

        <Paper
          style={{
            marginTop: 18,
            padding: 18,
            borderRadius: 14,
            background: "#fafafa",
            border: "1px solid #eee"
          }}
        >
          <Typography style={{ fontWeight: 800, marginBottom: 10 }}>
            Preparing UI...
          </Typography>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Chip label="Info" />
            <Chip label="KYC" />
            <Chip label="Underwriting" />
            <Chip label="Decision" />
          </div>

          <Divider style={{ marginTop: 16, marginBottom: 14 }} />

          <Typography style={{ color: "#666" }}>
            Stepper + details are loading...
          </Typography>
        </Paper>
      </div>
    )
  }

  renderInfoCard = (app: ApplicationDoc) => {
    const info = app.info
    if (!info) {
      return (
        <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
          <Typography variant="title" style={{ fontWeight: 700 }}>
            INFO Details
          </Typography>
          <Divider style={{ marginTop: 12, marginBottom: 12 }} />
          <Typography style={{ color: "#666" }}>
            No INFO submitted yet.
          </Typography>
        </Paper>
      )
    }

    return (
      <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
        <Typography variant="title" style={{ fontWeight: 700 }}>
          INFO Details
        </Typography>

        <Divider style={{ marginTop: 12, marginBottom: 12 }} />

        <Grid container>
          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Personal
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>DOB:</b> {safe(info.dob)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Gender:</b> {safe(info.gender)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Marital Status:</b> {safe(info.maritalStatus)}
            </Typography>

            <Typography style={{ marginTop: 12, color: "#666" }}>
              Submitted: {formatDateTime(info.submittedAt)}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Employment & Income
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Status:</b> {safe(info.employmentStatus)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Employer:</b> {safe(info.employerName)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Annual Income:</b> {formatMoney(info.annualIncome)}
            </Typography>
          </Grid>

          <Grid item xs={12} style={{ padding: 12 }}>
            <Divider style={{ marginTop: 8, marginBottom: 14 }} />

            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Address
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              {safe(info.addressLine1)}
              {info.addressLine2 ? `, ${info.addressLine2}` : ""}
              <br />
              {safe(info.city)}, {safe(info.state)} - {safe(info.postalCode)}
              <br />
              {safe(info.country)}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Divider style={{ marginTop: 8, marginBottom: 14 }} />

            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Bank Details
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Bank Name:</b> {safe(info.bankName)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Account Holder:</b> {safe(info.accountHolderName)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Account Number:</b> {safe(info.accountNumber)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>IFSC:</b> {safe(info.ifscCode)}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Divider style={{ marginTop: 8, marginBottom: 14 }} />

            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Nominee
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Name:</b> {safe(info.nomineeName)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Relation:</b> {safe(info.nomineeRelation)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>DOB:</b> {safe(info.nomineeDob)}
            </Typography>
          </Grid>

          <Grid item xs={12} style={{ padding: 12 }}>
            <Divider style={{ marginTop: 8, marginBottom: 14 }} />

            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              ID Details (Masked)
            </Typography>

            <Grid container>
              <Grid item xs={12} md={6} style={{ paddingRight: 10 }}>
                <Typography style={{ marginTop: 6 }}>
                  <b>Aadhaar:</b>{" "}
                  <span style={{ letterSpacing: 1, fontWeight: 700 }}>
                    {maskAadhaar(info.aadhaarNumber)}
                  </span>
                </Typography>
              </Grid>

              <Grid item xs={12} md={6}>
                <Typography style={{ marginTop: 6 }}>
                  <b>PAN:</b>{" "}
                  <span style={{ letterSpacing: 1, fontWeight: 700 }}>
                    {maskPan(info.panNumber)}
                  </span>
                </Typography>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Paper>
    )
  }

  renderKycCard = (app: ApplicationDoc) => {
    const kyc = app.kyc
    if (!kyc) {
      return (
        <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
          <Typography variant="title" style={{ fontWeight: 700 }}>
            KYC Details
          </Typography>
          <Divider style={{ marginTop: 12, marginBottom: 12 }} />
          <Typography style={{ color: "#666" }}>No KYC submitted yet.</Typography>
        </Paper>
      )
    }

    return (
      <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
        <Typography variant="title" style={{ fontWeight: 700 }}>
          KYC Details
        </Typography>

        <Divider style={{ marginTop: 12, marginBottom: 12 }} />

        <Grid container>
          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Document
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>ID Type:</b> {safe(kyc.idType)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>ID Number:</b> {safe(kyc.idNumber)}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              Verification
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Status:</b> {safe(kyc.status)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Result:</b> {safe(kyc.verificationResult)}
            </Typography>

            <Typography style={{ marginTop: 12, color: "#666" }}>
              Submitted: {formatDateTime(kyc.submittedAt)}
            </Typography>

            <Typography style={{ marginTop: 6, color: "#666" }}>
              Completed: {formatDateTime(kyc.completedAt)}
            </Typography>
          </Grid>

          <Grid item xs={12} style={{ padding: 12 }}>
            <Divider style={{ marginTop: 8, marginBottom: 14 }} />

            <Typography
              variant="subheading"
              style={{ fontWeight: 700, marginBottom: 10 }}
            >
              KYC Address
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              {safe(kyc.addressLine1)}
              {kyc.addressLine2 ? `, ${kyc.addressLine2}` : ""}
              <br />
              {safe(kyc.city)}, {safe(kyc.state)} - {safe(kyc.postalCode)}
              <br />
              {safe(kyc.country)}
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    )
  }

  renderUnderwritingCard = (app: ApplicationDoc) => {
    const uw = app.underwriting
    if (!uw) {
      return (
        <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
          <Typography variant="title" style={{ fontWeight: 700 }}>
            Underwriting Details
          </Typography>
          <Divider style={{ marginTop: 12, marginBottom: 12 }} />
          <Typography style={{ color: "#666" }}>
            No underwriting started yet.
          </Typography>
        </Paper>
      )
    }

    return (
      <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
        <Typography variant="title" style={{ fontWeight: 700 }}>
          Underwriting Details
        </Typography>

        <Divider style={{ marginTop: 12, marginBottom: 12 }} />

        <Grid container>
          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Typography style={{ fontWeight: 800, marginBottom: 10 }}>
              Inputs
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Income:</b> {formatMoney(uw.income)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Expenses:</b> {formatMoney(uw.expenses)}
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Credit Score:</b> {safe(uw.creditScore)}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6} style={{ padding: 12 }}>
            <Typography style={{ fontWeight: 800, marginBottom: 10 }}>
              Underwriting Status
            </Typography>

            <Typography style={{ marginTop: 6 }}>
              <b>Status:</b> {safe(uw.status)}
            </Typography>

            <Typography style={{ marginTop: 12, color: "#666" }}>
              Started: {formatDateTime(uw.startedAt)}
            </Typography>

            <Typography style={{ marginTop: 6, color: "#666" }}>
              Completed: {formatDateTime(uw.completedAt)}
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    )
  }

  renderDecisionCard = (app: ApplicationDoc) => {
    const decision = app.decision
    if (!decision) {
      return (
        <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
          <Typography variant="title" style={{ fontWeight: 700 }}>
            Final Decision
          </Typography>
          <Divider style={{ marginTop: 12, marginBottom: 12 }} />
          <Typography style={{ color: "#666" }}>
            No final decision yet.
          </Typography>
        </Paper>
      )
    }

    const isApproved = decision.status === "APPROVED"
    const isRejected = decision.status === "REJECTED"

    return (
      <Paper style={{ marginTop: 18, padding: 18, borderRadius: 12 }}>
        <Typography variant="title" style={{ fontWeight: 700 }}>
          Final Decision
        </Typography>

        <Divider style={{ marginTop: 12, marginBottom: 12 }} />

        <Chip
          label={safe(decision.status)}
          style={{
            fontWeight: 900,
            background: isApproved
              ? "rgba(34,197,94,0.18)"
              : isRejected
              ? "rgba(239,68,68,0.18)"
              : "rgba(100,116,139,0.12)"
          }}
        />

        <Typography style={{ marginTop: 14 }}>
          <b>Reason:</b> {safe(decision.reason)}
        </Typography>

        <Typography style={{ marginTop: 10, color: "#666" }}>
          Decided At: {formatDateTime(decision.decidedAt)}
        </Typography>

        <Typography style={{ marginTop: 6, color: "#666" }}>
          Actor Role: {safe(decision.decidedByRole)}
        </Typography>
      </Paper>
    )
  }

  render() {
    const app = this.state.application
    const steps = ["Info", "KYC", "Underwriting", "Decision"]

    const history = (app?.history || []).slice().reverse()

    const continueAllowed = this.canContinue()
    const continueMessage = this.getContinueMessage()

    return (
      <AppLayout title="Application Detail">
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

        {/* ✅ Better Loading UI */}
        {this.state.loading && this.renderLoadingUI()}

        {/* ✅ If no app after loading, show a clean UI */}
        {!this.state.loading && !app && (
          <Paper style={{ padding: 22, borderRadius: 14, textAlign: "center" }}>
            <Typography style={{ fontWeight: 900, fontSize: 16 }}>
              Application not available
            </Typography>
            <Typography style={{ marginTop: 8, color: "#666" }}>
              Please go back and try again.
            </Typography>

            <div style={{ marginTop: 14 }}>
              <Button
                variant="contained"
                style={{ background: "#111", color: "white", fontWeight: 900 }}
                onClick={() => Router.push("/applications")}
              >
                Go Back
              </Button>
            </div>
          </Paper>
        )}

        {!this.state.loading && app && (
          <div>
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
                      <b>Amount Requested:</b> {formatMoney(app.amountRequested)}
                    </Typography>

                    <Typography style={{ marginTop: 12, color: "#666" }}>
                      Created: {new Date(app.createdAt).toLocaleString()}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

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
                  {steps.map((label, idx) => {
                    const clickable = this.isStepClickable(idx)

                    return (
                      <Step key={label}>
                        <StepLabel
                          onClick={() => {
                            if (!clickable) return
                            this.goToStage(this.getStageByIndex(idx))
                          }}
                          style={{
                            cursor: clickable ? "pointer" : "not-allowed",
                            opacity: clickable ? 1 : 0.45
                          }}
                        >
                          {label}
                        </StepLabel>
                      </Step>
                    )
                  })}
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
                  Current stage is <b>{app.currentStage}</b>.
                </Typography>

                <Button
                  variant="raised"
                  color="primary"
                  onClick={this.goToCurrentStep}
                  disabled={!continueAllowed || this.state.roleLoading}
                >
                  Continue →
                </Button>
              </div>

              {!this.state.roleLoading && !continueAllowed && (
                <Typography
                  style={{
                    marginTop: 12,
                    color: this.getStatusColor(),
                    fontWeight: 700
                  }}
                >
                  {continueMessage}
                </Typography>
              )}

              {this.state.roleLoading && (
                <Typography style={{ marginTop: 12, color: "#666" }}>
                  Checking permissions...
                </Typography>
              )}
            </Paper>

            {this.renderInfoCard(app)}
            {this.renderKycCard(app)}
            {this.renderUnderwritingCard(app)}
            {this.renderDecisionCard(app)}

            <Paper
              style={{
                marginTop: 18,
                padding: 18,
                borderRadius: 12
              }}
            >
              <Typography variant="title" style={{ fontWeight: 700 }}>
                Audit Trail (History)
              </Typography>

              <Divider style={{ marginTop: 12, marginBottom: 12 }} />

              {history.length === 0 && (
                <Typography style={{ color: "#666" }}>
                  No history events yet.
                </Typography>
              )}

              {history.map(this.renderHistoryRow)}
            </Paper>
          </div>
        )}

        {/* ✅ Snackbar for all errors + messages */}
        <Snackbar
          open={this.state.snackbarOpen}
          autoHideDuration={2800}
          onClose={() => this.setState({ snackbarOpen: false })}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <Paper
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              minWidth: 280,
              maxWidth: 420,
              background:
                this.state.snackbarType === "error"
                  ? "#fee2e2"
                  : this.state.snackbarType === "success"
                  ? "#dcfce7"
                  : this.state.snackbarType === "warning"
                  ? "#fef3c7"
                  : "#e0f2fe",
              border:
                this.state.snackbarType === "error"
                  ? "1px solid #fecaca"
                  : this.state.snackbarType === "success"
                  ? "1px solid #bbf7d0"
                  : this.state.snackbarType === "warning"
                  ? "1px solid #fde68a"
                  : "1px solid #bae6fd"
            }}
          >
            <Typography style={{ fontWeight: 900 }}>
              {this.state.snackbarType.toUpperCase()}
            </Typography>

            <Typography style={{ marginTop: 4 }}>
              {this.state.snackbarMsg}
            </Typography>
          </Paper>
        </Snackbar>

      </AppLayout>
    )
  }
}

export default withRole(withRouter(ApplicationDetail), [
  "USER",
  "UNDERWRITER",
  "ADMIN"
])
