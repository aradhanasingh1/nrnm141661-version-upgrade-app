import React, { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  TextField,
  Paper,
  InputAdornment,
  IconButton,
} from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";
import VisibilityIcon from "@material-ui/icons/Visibility";
import Router from "next/router";

export default function ApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/applications")
      .then((res) => res.json())
      .then((data) => setApps(data))
      .catch((err) => console.error("Failed to load applications", err));
  }, []);

  const filteredApps = apps.filter((app) =>
    (app.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (app.email || "").toLowerCase().includes(search.toLowerCase()) ||
    (app.phone || "").toLowerCase().includes(search.toLowerCase()) ||
    (app.education || "").toLowerCase().includes(search.toLowerCase()) ||
    (app.address || "").toLowerCase().includes(search.toLowerCase())
  );

  const goToDetail = (appId) => {
    Router.push(`/applications/detail?id=${appId}`);
  };

  return (
    <DashboardLayout>
      {/* Prevent sidebar overlap */}
      <div
        style={{
          padding: 20,
          marginLeft: 0,
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* Header Section */}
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
          {/* Modern Search */}
          <TextField
            placeholder="Search applications..."
            variant="outlined"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: 320,
              backgroundColor: "#fff",
              borderRadius: 30,
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
              style: { borderRadius: 30 },
            }}
          />

          <Button
            variant="contained"
            color="primary"
            onClick={() => Router.push("/applications/add")}
          >
            + Add Application
          </Button>
        </div>

        {/* Table */}
        <Paper elevation={3} style={{ overflowX: "auto" }}>
          <Table>
            <TableHead style={{ backgroundColor: "#1e3a8a" }}>
              <TableRow>
                <TableCell style={{ color: "#fff", fontWeight: "bold" }}>
                  Name
                </TableCell>
                <TableCell style={{ color: "#fff", fontWeight: "bold" }}>
                  Email
                </TableCell>
                <TableCell style={{ color: "#fff", fontWeight: "bold" }}>
                  Phone
                </TableCell>
                <TableCell style={{ color: "#fff", fontWeight: "bold" }}>
                  Education
                </TableCell>
                <TableCell style={{ color: "#fff", fontWeight: "bold" }}>
                  Address
                </TableCell>
                <TableCell style={{ color: "#fff", fontWeight: "bold" }}>
                  View
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredApps.map((app) => (
                <TableRow
                  key={app._id}
                  hover
                  style={{ cursor: "pointer" }}
                  onClick={() => goToDetail(app._id)}   // ✅ Row click remains
                >
                  <TableCell>{app.name}</TableCell>
                  <TableCell>{app.email}</TableCell>
                  <TableCell>{app.phone}</TableCell>
                  <TableCell>{app.education}</TableCell>
                  <TableCell>{app.address}</TableCell>
                  <TableCell
                    onClick={(e) => {
                      e.stopPropagation(); // ✅ Prevent double navigation
                      goToDetail(app._id);
                    }}
                  >
                    <IconButton color="primary">
                      <VisibilityIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </div>
    </DashboardLayout>
  );
}
