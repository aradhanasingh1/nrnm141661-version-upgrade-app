// @ts-nocheck
import React from "react";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  FormControl,
  InputLabel,
  Input,
  Button,
  Chip,
  TablePagination,
  InputAdornment,
} from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";
import VisibilityIcon from "@material-ui/icons/Visibility";
import Router from "next/router";

class ApplicationsPage extends React.Component {
  state = {
    apps: [],
    search: "",
    loading: true,
    page: 0,
    rowsPerPage: 10,
  };

  componentDidMount() {
    this.fetchApplications();
  }

  fetchApplications = async () => {
    try {
      const res = await fetch("/api/applications");
      if (!res.ok) throw new Error("Failed to fetch applications");
      const data = await res.json();
      this.setState({ apps: data.data || [], loading: false });
    } catch (err) {
      console.error("Error loading applications:", err);
      this.setState({ loading: false });
    }
  };

  setSearch = (value) => this.setState({ search: value });

  goToDetail = (appId) => {
    Router.push(`/applications/detail?id=${appId}`);
  };

  handleChangePage = (event, newPage) => {
    this.setState({ page: newPage });
  };

  handleChangeRowsPerPage = (event) => {
    this.setState({
      rowsPerPage: parseInt(event.target.value, 10),
      page: 0, // reset to first page when rows per page changes
    });
  };

  render() {
    const { apps, search, loading, page, rowsPerPage } = this.state;

    // Sort newest → oldest
    const sortedApps = [...apps].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt) -
        new Date(a.updatedAt || a.createdAt),
    );

    // Filter apps
    const filteredApps = sortedApps.filter(
      (app) =>
        (app.name || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.email || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.phone || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.education || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.address || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.currentStage || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.currentStatus || "").toLowerCase().includes(search.toLowerCase()),
    );

    // Paginated apps
    const paginatedApps = filteredApps.slice(
      page * rowsPerPage,
      Math.min(page * rowsPerPage + rowsPerPage, filteredApps.length),
    );

    return (
      <DashboardLayout>
        <div style={{ padding: 20, width: "100%", boxSizing: "border-box" }}>
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 25,
              flexWrap: "wrap",
              gap: 15,
            }}
          >
            {/* Search */}
            <FormControl style={{ minWidth: 250 }}>
              <InputLabel htmlFor="search"></InputLabel>
              <Input
                id="search"
                value={search}
                onChange={(e) => this.setSearch(e.target.value)}
                startAdornment={
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                }
              />
            </FormControl>

            {/* Add Button */}
            <Button
              variant="contained"
              color="primary"
              onClick={() => Router.push("/applications/add")}
            >
              + Add Application
            </Button>
          </div>

          {/* Table */}
          <Paper style={{ width: "100%", overflowX: "auto" }}>
            {loading ? (
              <div style={{ padding: 20 }}>Loading applications...</div>
            ) : (
              //    <Table stickyHeader style={{ minWidth: 650 }}>
              <Table style={{ width: "100%", tableLayout: "fixed" }}>
                <TableHead style={{ backgroundColor: "#1e3a8a" }}>
                  <TableRow>
                    <TableCell
                      style={{
                        maxWidth: 150,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Name
                    </TableCell>
                    <TableCell
                      style={{
                        maxWidth: 150,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Email
                    </TableCell>
                    <TableCell
                      style={{
                        maxWidth: 150,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Phone
                    </TableCell>
                    <TableCell
                      style={{
                        maxWidth: 150,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Current Stage
                    </TableCell>
                    <TableCell
                      style={{
                        maxWidth: 150,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Status
                    </TableCell>
                    <TableCell
                      style={{
                        maxWidth: 150,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      View
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {paginatedApps.map((app) => (
                    <TableRow
                      key={app._id}
                      hover
                      style={{ cursor: "pointer" }}
                      onClick={() => this.goToDetail(app._id)}
                    >
                      <TableCell
                        style={{
                          maxWidth: 200,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {app.name}
                      </TableCell>
                      <TableCell
                        style={{
                          maxWidth: 200,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {app.email}
                      </TableCell>
                      <TableCell>{app.phone}</TableCell>
                      <TableCell>
                        <span
                          style={{
                            color:
                              app.currentStatus === "Approved"
                                ? "blue"
                                : app.currentStatus === "Rejected"
                                  ? "red"
                                  : "black",
                            fontWeight: "bold",
                          }}
                        >
                          {app.currentStage || "-"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={app.currentStatus || "-"}
                          color={
                            app.currentStatus === "Approved"
                              ? "primary"
                              : app.currentStatus === "Rejected"
                                ? "secondary"
                                : "default"
                          }
                        />
                      </TableCell>
                      <TableCell
                        onClick={(e) => {
                          e.stopPropagation();
                          this.goToDetail(app._id);
                        }}
                      >
                        <Button color="primary">
                          <VisibilityIcon />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>

          {/* Pagination */}
          <TablePagination
            component="div"
            count={filteredApps.length}
            page={page}
            rowsPerPage={rowsPerPage}
            onChangePage={this.handleChangePage} // use old prop name
            onChangeRowsPerPage={this.handleChangeRowsPerPage} // old prop
            rowsPerPageOptions={[5, 10, 25, 50]}
          />
        </div>
      </DashboardLayout>
    );
  }
}

export default ApplicationsPage;
