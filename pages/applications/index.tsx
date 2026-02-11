import React from "react"
import Router from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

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
import Divider from "@material-ui/core/Divider"

import Chip from "@material-ui/core/Chip"
import IconButton from "@material-ui/core/IconButton"
import Menu from "@material-ui/core/Menu"
import Grid from "@material-ui/core/Grid"

import MoreVertIcon from "@material-ui/icons/MoreVert"
import RefreshIcon from "@material-ui/icons/Refresh"
import AddIcon from "@material-ui/icons/Add"
import ClearIcon from "@material-ui/icons/Clear"
import SearchIcon from "@material-ui/icons/Search"

type ApplicationType = "INDIVIDUAL" | "BUSINESS"
type ProductType = "ACCOUNT" | "LOAN" | "CARD" | "INSURANCE"
type StageType = "INFO" | "KYC" | "UNDERWRITING" | "DECISION"
type StatusType = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED"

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
  currentStage: StageType
  currentStatus: StatusType
  createdAt: string
}

type ColumnKey =
  | "applicant"
  | "applicationType"
  | "productType"
  | "amountRequested"
  | "currentStage"
  | "currentStatus"
  | "createdAt"

type SortDir = "ASC" | "DESC"

interface State {
  loading: boolean
  applications: AppDoc[]
  error: string | null

  // create dialog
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

  // top search
  search: string

  // column filters
  filterStage: "" | StageType
  filterStatus: "" | StatusType
  filterProduct: "" | ProductType
  filterApplicationType: "" | ApplicationType

  // sorting
  sortColumn: ColumnKey
  sortDir: SortDir

  // pagination
  page: number
  pageSize: number

  // column menu
  menuAnchor: HTMLElement | null
  activeColumn: ColumnKey | null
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
    country: "India",

    search: "",

    filterStage: "",
    filterStatus: "",
    filterProduct: "",
    filterApplicationType: "",

    sortColumn: "createdAt",
    sortDir: "DESC",

    page: 1,
    pageSize: 7,

    menuAnchor: null,
    activeColumn: null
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
    this.setState({ dialogOpen: false, error: null })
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

  // ---------------------------
  //  Column menu
  // ---------------------------
  openColumnMenu = (e: React.MouseEvent, column: ColumnKey) => {
    e.stopPropagation()
    this.setState({ menuAnchor: e.currentTarget as any, activeColumn: column })
  }

  closeColumnMenu = () => {
    this.setState({ menuAnchor: null, activeColumn: null })
  }

  setSort = (column: ColumnKey, dir: SortDir) => {
    this.setState({ sortColumn: column, sortDir: dir, page: 1 })
    this.closeColumnMenu()
  }

  clearColumnFilter = () => {
    const col = this.state.activeColumn
    if (!col) return

    if (col === "currentStage") this.setState({ filterStage: "", page: 1 })
    if (col === "currentStatus") this.setState({ filterStatus: "", page: 1 })
    if (col === "productType") this.setState({ filterProduct: "", page: 1 })
    if (col === "applicationType")
      this.setState({ filterApplicationType: "", page: 1 })

    this.closeColumnMenu()
  }

  applyColumnFilter = (value: any) => {
    const col = this.state.activeColumn
    if (!col) return

    if (col === "currentStage") this.setState({ filterStage: value, page: 1 })
    if (col === "currentStatus") this.setState({ filterStatus: value, page: 1 })
    if (col === "productType") this.setState({ filterProduct: value, page: 1 })
    if (col === "applicationType")
      this.setState({ filterApplicationType: value, page: 1 })

    this.closeColumnMenu()
  }

  // ---------------------------
  //  Chip styles
  // ---------------------------
  getStageChipStyle = (stage: StageType) => {
    if (stage === "INFO") return { background: "#e3f2fd", color: "#1565c0" }
    if (stage === "KYC") return { background: "#fff8e1", color: "#8d6e63" }
    if (stage === "UNDERWRITING")
      return { background: "#ede7f6", color: "#4527a0" }
    return { background: "#e8f5e9", color: "#2e7d32" }
  }

  getStatusChipStyle = (status: StatusType) => {
    if (status === "DRAFT") return { background: "#eceff1", color: "#37474f" }
    if (status === "SUBMITTED")
      return { background: "#e3f2fd", color: "#0d47a1" }
    if (status === "APPROVED")
      return { background: "#e8f5e9", color: "#1b5e20" }
    return { background: "#ffebee", color: "#b71c1c" }
  }

  // ---------------------------
  //  Filtering + sorting
  // ---------------------------
  applySearchFilterSort = (apps: AppDoc[]): AppDoc[] => {
    const {
      search,
      filterStage,
      filterStatus,
      filterProduct,
      filterApplicationType,
      sortColumn,
      sortDir
    } = this.state

    const s = search.trim().toLowerCase()

    let result = apps.filter(app => {
      const searchMatch =
        !s ||
        (app.firstName + " " + app.lastName).toLowerCase().includes(s) ||
        app.email.toLowerCase().includes(s) ||
        app.phone.toLowerCase().includes(s) ||
        app._id.toLowerCase().includes(s)

      const stageMatch = !filterStage || app.currentStage === filterStage
      const statusMatch = !filterStatus || app.currentStatus === filterStatus
      const productMatch = !filterProduct || app.productType === filterProduct
      const typeMatch =
        !filterApplicationType ||
        app.applicationType === filterApplicationType

      return searchMatch && stageMatch && statusMatch && productMatch && typeMatch
    })

    result = result.sort((a, b) => {
      const dir = sortDir === "ASC" ? 1 : -1

      const getVal = (app: AppDoc) => {
        if (sortColumn === "applicant")
          return (app.firstName + " " + app.lastName).toLowerCase()
        if (sortColumn === "applicationType") return app.applicationType
        if (sortColumn === "productType") return app.productType
        if (sortColumn === "amountRequested") return app.amountRequested
        if (sortColumn === "currentStage") return app.currentStage
        if (sortColumn === "currentStatus") return app.currentStatus
        if (sortColumn === "createdAt")
          return new Date(app.createdAt).getTime()
        return ""
      }

      const av = getVal(a)
      const bv = getVal(b)

      if (typeof av === "number" && typeof bv === "number") return dir * (av - bv)
      return dir * String(av).localeCompare(String(bv))
    })

    return result
  }

  // ---------------------------
  //  Render
  // ---------------------------
  render() {
    const filteredApps = this.applySearchFilterSort(this.state.applications)

    const total = filteredApps.length
    const totalPages = Math.max(1, Math.ceil(total / this.state.pageSize))

    const page = Math.min(this.state.page, totalPages)
    const startIndex = (page - 1) * this.state.pageSize
    const endIndex = startIndex + this.state.pageSize
    const paginatedApps = filteredApps.slice(startIndex, endIndex)

    return (
      <AppLayout title="Applications Dashboard">
        {/* TOP HEADER ROW */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
            marginBottom: 12
          }}
        >
          <div>
            <Typography style={{ fontWeight: 1000, color: "#6b7280", fontSize: 20 }}>
              Manage and track onboarding applications
            </Typography>
          </div>

          {/* COMMON SEARCH BAR (BETWEEN TITLE AND BUTTONS) */}
          <div
            style={{
              flex: 1,
              minWidth: 260,
              maxWidth: 520,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 14px",
              borderRadius: 14,
              border: "1px solid #e5e7eb",
              background: "#fff",
              boxShadow: "0 10px 22px rgba(15,23,42,0.06)"
            }}
          >
            <SearchIcon style={{ color: "#64748b" }} />
            <input
              value={this.state.search}
              onChange={e => this.setState({ search: e.target.value, page: 1 })}
              placeholder="Search by name, email, phone, ID..."
              style={{
                border: "none",
                outline: "none",
                width: "100%",
                fontSize: 14,
                fontWeight: 700,
                color: "#0f172a",
                background: "transparent"
              }}
            />

            {this.state.search.trim() && (
              <IconButton
                size="small"
                onClick={() => this.setState({ search: "", page: 1 })}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            )}
          </div>

          {/* ACTIONS */}
          <div style={{ display: "flex", gap: 10 }}>
            <Button
              variant="outlined"
              onClick={this.loadApplications}
              style={{
                borderRadius: 12,
                fontWeight: 900,
                textTransform: "none"
              }}
              startIcon={<RefreshIcon />}
            >
              Refresh
            </Button>

            <Button
              variant="contained"
              color="primary"
              onClick={this.openDialog}
              style={{
                borderRadius: 12,
                fontWeight: 900,
                textTransform: "none",
                boxShadow: "0 12px 22px rgba(37,99,235,0.25)"
              }}
              startIcon={<AddIcon />}
            >
              Create
            </Button>
          </div>
        </div>

        <Divider style={{ marginBottom: 16 }} />

        {/* TABLE CONTAINER (FIXED HEIGHT) */}
        <Paper
          style={{
            borderRadius: 18,
            overflow: "hidden",
            border: "1px solid #eef2f7",
            background: "#fff",
            boxShadow: "0 18px 50px rgba(15,23,42,0.08)"
          }}
        >
          {/* Table header info */}
          <div
            style={{
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid #eef2f7",
              background: "linear-gradient(180deg, #ffffff, #f8fafc)"
            }}
          >
            <Typography style={{ fontWeight: 900, color: "#0f172a" }}>
              Showing {paginatedApps.length} of {total} result(s)
            </Typography>

            {(this.state.filterStage ||
              this.state.filterStatus ||
              this.state.filterProduct ||
              this.state.filterApplicationType) && (
              <Button
                variant="outlined"
                onClick={() =>
                  this.setState({
                    filterStage: "",
                    filterStatus: "",
                    filterProduct: "",
                    filterApplicationType: "",
                    page: 1
                  })
                }
                style={{
                  borderRadius: 12,
                  fontWeight: 900,
                  textTransform: "none"
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>

          {/* LOADING */}
          {this.state.loading && (
            <div style={{ padding: 22 }}>
              <CircularProgress />
            </div>
          )}

          {/* ERROR */}
          {!this.state.loading && this.state.error && (
            <div style={{ padding: 18 }}>
              <Typography style={{ color: "#b91c1c", fontWeight: 900 }}>
                {this.state.error}
              </Typography>
            </div>
          )}

          {/* TABLE (SCROLL INSIDE FIXED HEIGHT) */}
          {!this.state.loading && !this.state.error && (
            <div
              style={{
                height: 320, // FIXED SIZE HERE
                overflowY: "auto"
              }}
            >
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    {this.renderHeaderCell("Applicant", "applicant")}
                    {this.renderHeaderCell("Type", "applicationType")}
                    {this.renderHeaderCell("Product", "productType")}
                    {this.renderHeaderCell("Amount", "amountRequested")}
                    {this.renderHeaderCell("Stage", "currentStage")}
                    {this.renderHeaderCell("Status", "currentStatus")}
                    {this.renderHeaderCell("Created", "createdAt")}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {paginatedApps.map(app => {
                    const stageStyle = Object.assign(
                      {},
                      this.getStageChipStyle(app.currentStage),
                      { fontWeight: 900 }
                    )

                    const statusStyle = Object.assign(
                      {},
                      this.getStatusChipStyle(app.currentStatus),
                      { fontWeight: 900 }
                    )

                    return (
                      <TableRow
                        key={app._id}
                        hover
                        style={{ cursor: "pointer" }}
                        onClick={() => this.openDetail(app._id)}
                      >
                        <TableCell style={{ fontWeight: 900 }}>
                          <div style={{ fontWeight: 1000, color: "#0f172a" }}>
                            {app.firstName} {app.lastName}
                          </div>
                          <div style={{ color: "#64748b", fontSize: 13 }}>
                            {app.email}
                          </div>
                        </TableCell>

                        <TableCell style={{ fontWeight: 900 }}>
                          {app.applicationType}
                        </TableCell>

                        <TableCell style={{ fontWeight: 900 }}>
                          {app.productType}
                        </TableCell>

                        <TableCell style={{ fontWeight: 900 }}>
                          ₹{app.amountRequested.toLocaleString()}
                        </TableCell>

                        <TableCell>
                          <Chip
                            label={app.currentStage}
                            style={stageStyle}
                            size="small"
                          />
                        </TableCell>

                        <TableCell>
                          <Chip
                            label={app.currentStatus}
                            style={statusStyle}
                            size="small"
                          />
                        </TableCell>

                        <TableCell style={{ color: "#475569", fontWeight: 800 }}>
                          {new Date(app.createdAt).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    )
                  })}

                  {paginatedApps.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} style={{ padding: 20 }}>
                        <Typography style={{ color: "#64748b", fontWeight: 900 }}>
                          No applications found.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {/* PAGINATION */}
          {!this.state.loading && !this.state.error && (
            <div
              style={{
                padding: 14,
                borderTop: "1px solid #eef2f7",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#fff"
              }}
            >
              <Typography style={{ color: "#475569", fontWeight: 900 }}>
                Page {page} of {totalPages}
              </Typography>

              <div style={{ display: "flex", gap: 10 }}>
                <Button
                  variant="outlined"
                  disabled={page <= 1}
                  onClick={() => this.setState({ page: page - 1 })}
                  style={{ borderRadius: 12, fontWeight: 900, textTransform: "none" }}
                >
                  Prev
                </Button>

                <Button
                  variant="outlined"
                  disabled={page >= totalPages}
                  onClick={() => this.setState({ page: page + 1 })}
                  style={{ borderRadius: 12, fontWeight: 900, textTransform: "none" }}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Paper>

        {/* COLUMN MENU */}
        <Menu
          anchorEl={this.state.menuAnchor}
          open={Boolean(this.state.menuAnchor)}
          onClose={this.closeColumnMenu}
        >
          <MenuItem
            onClick={() =>
              this.setSort(this.state.activeColumn as ColumnKey, "ASC")
            }
          >
            Sort ASC
          </MenuItem>

          <MenuItem
            onClick={() =>
              this.setSort(this.state.activeColumn as ColumnKey, "DESC")
            }
          >
            Sort DESC
          </MenuItem>

          <Divider />

          {this.renderColumnFilterMenu()}

          <Divider />

          <MenuItem onClick={this.clearColumnFilter} style={{ color: "#b91c1c" }}>
            Clear Column Filter
          </MenuItem>
        </Menu>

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
                onChange={e => this.setState({ amountRequested: e.target.value })}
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
              variant="contained"
              onClick={this.createApplication}
              disabled={this.state.createLoading}
            >
              {this.state.createLoading ? "Creating..." : "Create"}
            </Button>
          </DialogActions>
        </Dialog>
      </AppLayout>
    )
  }

  // ---------------------------
  // Header cell with 3 dots
  // ---------------------------
  renderHeaderCell = (label: string, col: ColumnKey) => {
    const isSorted = this.state.sortColumn === col

    return (
      <TableCell
        style={{
          fontWeight: 1000,
          color: "#0f172a",
          background: "#f8fafc",
          borderBottom: "1px solid #e5e7eb",
          whiteSpace: "nowrap"
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {label}
            {isSorted && (
              <span style={{ fontSize: 12, color: "#2563eb", fontWeight: 1000 }}>
                ({this.state.sortDir})
              </span>
            )}
          </span>

          <IconButton size="small" onClick={e => this.openColumnMenu(e, col)}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
        </div>
      </TableCell>
    )
  }

  // ---------------------------
  // Column-specific filter menu
  // ---------------------------
  renderColumnFilterMenu = () => {
    const col = this.state.activeColumn
    if (!col) return null

    // Only show filter options for specific columns
    if (col === "currentStage") {
      return (
        <>
          <MenuItem onClick={() => this.applyColumnFilter("")}>All</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("INFO")}>INFO</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("KYC")}>KYC</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("UNDERWRITING")}>
            UNDERWRITING
          </MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("DECISION")}>
            DECISION
          </MenuItem>
        </>
      )
    }

    if (col === "currentStatus") {
      return (
        <>
          <MenuItem onClick={() => this.applyColumnFilter("")}>All</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("DRAFT")}>DRAFT</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("SUBMITTED")}>
            SUBMITTED
          </MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("APPROVED")}>
            APPROVED
          </MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("REJECTED")}>
            REJECTED
          </MenuItem>
        </>
      )
    }

    if (col === "productType") {
      return (
        <>
          <MenuItem onClick={() => this.applyColumnFilter("")}>All</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("ACCOUNT")}>
            ACCOUNT
          </MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("LOAN")}>LOAN</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("CARD")}>CARD</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("INSURANCE")}>
            INSURANCE
          </MenuItem>
        </>
      )
    }

    if (col === "applicationType") {
      return (
        <>
          <MenuItem onClick={() => this.applyColumnFilter("")}>All</MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("INDIVIDUAL")}>
            INDIVIDUAL
          </MenuItem>
          <MenuItem onClick={() => this.applyColumnFilter("BUSINESS")}>
            BUSINESS
          </MenuItem>
        </>
      )
    }

    // default: no filter for this column
    return (
      <MenuItem disabled style={{ opacity: 0.7 }}>
        No filter options for this column
      </MenuItem>
    )
  }
}

export default withRole(ApplicationsPage, ["USER", "UNDERWRITER", "ADMIN"])
