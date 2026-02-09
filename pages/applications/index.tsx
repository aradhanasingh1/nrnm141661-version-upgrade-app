import React from "react"
import Router from "next/router"
import withRole from "../../components/withRole"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Table from "@material-ui/core/Table"
import TableHead from "@material-ui/core/TableHead"
import TableRow from "@material-ui/core/TableRow"
import TableCell from "@material-ui/core/TableCell"
import TableBody from "@material-ui/core/TableBody"
import CircularProgress from "@material-ui/core/CircularProgress"

import Dialog from "@material-ui/core/Dialog"
import DialogTitle from "@material-ui/core/DialogTitle"
import DialogContent from "@material-ui/core/DialogContent"
import DialogActions from "@material-ui/core/DialogActions"
import TextField from "@material-ui/core/TextField"

import FormControl from "@material-ui/core/FormControl"
import InputLabel from "@material-ui/core/InputLabel"
import Select from "@material-ui/core/Select"
import MenuItem from "@material-ui/core/MenuItem"

type ApplicationType = "INDIVIDUAL" | "BUSINESS"
type ProductType = "ACCOUNT" | "LOAN" | "CARD" | "INSURANCE"

interface AppDoc {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  applicationType: ApplicationType
  productType: ProductType
  amountRequested: number
  country: string
  currentStage: string
  currentStatus: string
  createdAt: string
}

interface State {
  loading: boolean
  applications: AppDoc[]
  error: string | null

  // dialog
  dialogOpen: boolean
  createLoading: boolean

  firstName: string
  lastName: string
  email: string
  phone: string
  applicationType: ApplicationType
  productType: ProductType
  amountRequested: string
  country: string
}

class ApplicationsPage extends React.Component<{}, State> {
  state: State = {
    loading: true,
    applications: [],
    error: null,

    dialogOpen: false,
    createLoading: false,

    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    applicationType: "INDIVIDUAL",
    productType: "LOAN",
    amountRequested: "",
    country: "India"
  }

  componentDidMount() {
    this.loadApplications()
  }

  loadApplications = async () => {
    this.setState({ loading: true, error: null })

    try {
      const res = await fetch("/api/applications")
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

  openDialog = () => {
    this.setState({
      dialogOpen: true,
      createLoading: false,
      error: null,

      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      applicationType: "INDIVIDUAL",
      productType: "LOAN",
      amountRequested: "",
      country: "India"
    })
  }

  closeDialog = () => {
    this.setState({ dialogOpen: false })
  }

  createApplication = async () => {
    const {
      firstName,
      lastName,
      email,
      phone,
      applicationType,
      productType,
      amountRequested,
      country
    } = this.state

    // simple UI validation (backend has Zod anyway)
    if (!firstName.trim()) return this.setState({ error: "First name required" })
    if (!lastName.trim()) return this.setState({ error: "Last name required" })
    if (!email.trim()) return this.setState({ error: "Email required" })
    if (!phone.trim()) return this.setState({ error: "Phone required" })
    if (!country.trim()) return this.setState({ error: "Country required" })

    const parsedAmount = Number(amountRequested)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return this.setState({ error: "Amount must be a number > 0" })
    }

    this.setState({ createLoading: true, error: null })

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          applicationType,
          productType,
          amountRequested: parsedAmount,
          country
        })
      })

      const data = await res.json()

      if (!res.ok) {
        this.setState({
          createLoading: false,
          error: data.message || "Create failed"
        })
        return
      }

      this.setState({
        createLoading: false,
        dialogOpen: false
      })

      await this.loadApplications()
    } catch (err) {
      this.setState({
        createLoading: false,
        error: "Network error"
      })
    }
  }

  openDetail = (id: string) => {
    Router.push(`/applications/detail?id=${id}`)
  }

  render() {
    return (
      <div style={{ padding: 24 }}>
        <Paper style={{ padding: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14
            }}
          >
            <Typography variant="title">Applications</Typography>

            <Button variant="raised" color="primary" onClick={this.openDialog}>
              Create New Application
            </Button>
          </div>

          {this.state.loading && (
            <div style={{ padding: 20 }}>
              <CircularProgress />
            </div>
          )}

          {!this.state.loading && this.state.error && (
            <Typography style={{ color: "red", marginTop: 10 }}>
              {this.state.error}
            </Typography>
          )}

          {!this.state.loading && !this.state.error && (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Applicant</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Product</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Stage</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Created</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {this.state.applications.map(app => (
                  <TableRow
                    key={app._id}
                    hover
                    style={{ cursor: "pointer" }}
                    onClick={() => this.openDetail(app._id)}
                  >
                    <TableCell>
                      {app.firstName} {app.lastName}
                    </TableCell>
                    <TableCell>{app.applicationType}</TableCell>
                    <TableCell>{app.productType}</TableCell>
                    <TableCell>{app.amountRequested}</TableCell>
                    <TableCell>{app.currentStage}</TableCell>
                    <TableCell>{app.currentStatus}</TableCell>
                    <TableCell>
                      {new Date(app.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}

                {this.state.applications.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} style={{ color: "#777" }}>
                      No applications found. Create your first application.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </Paper>

        {/* CREATE DIALOG */}
        <Dialog open={this.state.dialogOpen} onClose={this.closeDialog}>
          <DialogTitle>Create New Application</DialogTitle>

          <DialogContent style={{ width: 520, maxWidth: "100%" }}>
            <div style={{ marginTop: 10 }}>
              <TextField
                fullWidth
                label="First Name"
                value={this.state.firstName}
                onChange={e => this.setState({ firstName: e.target.value })}
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <TextField
                fullWidth
                label="Last Name"
                value={this.state.lastName}
                onChange={e => this.setState({ lastName: e.target.value })}
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <TextField
                fullWidth
                label="Email"
                value={this.state.email}
                onChange={e => this.setState({ email: e.target.value })}
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <TextField
                fullWidth
                label="Phone"
                value={this.state.phone}
                onChange={e => this.setState({ phone: e.target.value })}
              />
            </div>

            <div style={{ marginTop: 16 }}>
              <FormControl fullWidth>
                <InputLabel>Application Type</InputLabel>
                <Select
                  value={this.state.applicationType}
                  onChange={e =>
                    this.setState({
                      applicationType: e.target.value as ApplicationType
                    })
                  }
                >
                  <MenuItem value="INDIVIDUAL">INDIVIDUAL</MenuItem>
                  <MenuItem value="BUSINESS">BUSINESS</MenuItem>
                </Select>
              </FormControl>
            </div>

            <div style={{ marginTop: 16 }}>
              <FormControl fullWidth>
                <InputLabel>Product Type</InputLabel>
                <Select
                  value={this.state.productType}
                  onChange={e =>
                    this.setState({
                      productType: e.target.value as ProductType
                    })
                  }
                >
                  <MenuItem value="ACCOUNT">ACCOUNT</MenuItem>
                  <MenuItem value="LOAN">LOAN</MenuItem>
                  <MenuItem value="CARD">CARD</MenuItem>
                  <MenuItem value="INSURANCE">INSURANCE</MenuItem>
                </Select>
              </FormControl>
            </div>

            <div style={{ marginTop: 16 }}>
              <TextField
                fullWidth
                label="Amount Requested"
                value={this.state.amountRequested}
                onChange={e =>
                  this.setState({ amountRequested: e.target.value })
                }
              />
            </div>

            <div style={{ marginTop: 16 }}>
              <TextField
                fullWidth
                label="Country"
                value={this.state.country}
                onChange={e => this.setState({ country: e.target.value })}
              />
            </div>

            {this.state.error && (
              <Typography style={{ marginTop: 12, color: "red" }}>
                {this.state.error}
              </Typography>
            )}
          </DialogContent>

          <DialogActions>
            <Button
              onClick={this.closeDialog}
              disabled={this.state.createLoading}
            >
              Cancel
            </Button>

            <Button
              color="primary"
              variant="raised"
              onClick={this.createApplication}
              disabled={this.state.createLoading}
            >
              {this.state.createLoading ? "Creating..." : "Create"}
            </Button>
          </DialogActions>
        </Dialog>
      </div>
    )
  }
}

export default withRole(ApplicationsPage, ["USER", "UNDERWRITER", "ADMIN"])
