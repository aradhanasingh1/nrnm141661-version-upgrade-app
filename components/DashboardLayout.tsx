// @ts-nocheck
import * as React from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemText,
  Button,
  AppBar,
  Toolbar,
  Typography,
} from "@material-ui/core";
import Router from "next/router";

const drawerWidth = 180;
const headerHeight = 64;

const DashboardLayout = (props) => {
  const { children } = props;

  // Get role from localStorage safely
  const role =
    typeof window !== "undefined" ? localStorage.getItem("role") : null;

  const isAdmin = role && role.toLowerCase() === "admin";

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("role");
    window.location.href = "/login";
  };

  return (
    <div>
      {/* ================= HEADER ================= */}
      <AppBar
        position="fixed"
        style={{
          backgroundColor: "#5870b3",
          height: headerHeight,
          justifyContent: "center",
        }}
      >
        <Toolbar style={{ display: "flex", justifyContent: "space-between" }}>
          {/* Left */}
          <div style={{ flex: 1 }}>
            {isAdmin && (
              <Typography
                variant="body1"
                style={{ fontWeight: "bold", color: "#fff" }}
              >
                ADMIN
              </Typography>
            )}
          </div>

          {/* Center */}
          <div style={{ flex: 1, textAlign: "center" }}>
            <Typography
              variant="headline" // replaced deprecated "headline"
              style={{ fontWeight: "bold", color: "#fff" }}
            >
              MSVI
            </Typography>
          </div>

          {/* Right */}
          <div style={{ flex: 1, textAlign: "right" }}>
            <Button
              variant="contained"
              color="secondary"
              onClick={handleLogout}
              style={{ fontWeight: "bold" }}
            >
              Logout
            </Button>
          </div>
        </Toolbar>
      </AppBar>

      {/* ================= BODY ================= */}
      <div style={{ display: "flex" }}>
        {/* SIDEBAR */}
        <Drawer
          variant="permanent"
          anchor="left"
          PaperProps={{
            style: {
              width: drawerWidth,
              backgroundColor: "#5870b3",
              color: "#fff",
              top: headerHeight,
              height: `calc(100% - ${headerHeight}px)`,
            },
          }}
        >
          <List>
            <ListItem
              button
              onClick={() => (window.location.href = "/dashboard")}
            >
              <ListItemText primary="Dashboard" />
            </ListItem>
            <ListItem button onClick={() => Router.push("/applications")}>
              <ListItemText primary="Applications" />
            </ListItem>

            {isAdmin && (
              <>
                <ListItem
                  button
                  onClick={() => (window.location.href = "/reports")}
                >
                  <ListItemText primary="Reports" />
                </ListItem>

                <ListItem
                  button
                  onClick={() => (window.location.href = "/settings")}
                >
                  <ListItemText primary="Settings" />
                </ListItem>
              </>
            )}
          </List>
        </Drawer>

        {/* CONTENT AREA */}
        <main
          style={{
            flexGrow: 1,
            marginLeft: drawerWidth,
            marginTop: headerHeight,
            padding: 32,
            minHeight: "100vh",
            backgroundColor: "#f4f6f8",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
