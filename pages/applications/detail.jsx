import React, { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Button,
  CircularProgress,
  Grid,
  Divider,
} from "@material-ui/core";

const steps = ["Info", "KYC", "Underwriting", "Decision"];

export default function ApplicationDetail() {
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState(null);

  // Get ID from URL
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const applicationId = urlParams.get("id");
      setId(applicationId);
    }
  }, []);

  // Fetch application
  useEffect(() => {
    if (id) {
      fetch("/api/applications?id=" + id)
        .then((res) => res.json())
        .then((data) => {
          setApp(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div style={{ padding: 30 }}>
          <CircularProgress />
        </div>
      </DashboardLayout>
    );
  }

  if (!app) {
    return (
      <DashboardLayout>
        <Typography color="error" style={{ padding: 20 }}>
          Application not found.
        </Typography>
      </DashboardLayout>
    );
  }

  const activeStep = steps.indexOf(app.currentStage);

  return (
    <DashboardLayout>
      <div style={{ padding: 30 }}>

        {/* ===== Header Card ===== */}
        <Card style={{ marginBottom: 30 }}>
          <CardContent>
            <Typography variant="h5">{app.name}</Typography>

            <div style={{ marginTop: 15 }}>
              <Chip
                label={"Stage: " + app.currentStage}
                color="primary"
                style={{ marginRight: 10 }}
              />
              <Chip
                label={"Status: " + app.currentStatus}
                color="secondary"
              />
            </div>
          </CardContent>
        </Card>

        {/* ===== Full Application Details ===== */}
        <Card style={{ marginBottom: 30 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Application Information
            </Typography>

            <Divider style={{ marginBottom: 20 }} />

            <Grid container spacing={3}>
              <Grid item xs={6}>
                <Typography><strong>Email:</strong> {app.email}</Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography><strong>Phone:</strong> {app.phone}</Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography><strong>Education:</strong> {app.education}</Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography><strong>Address:</strong> {app.address}</Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* ===== Stepper ===== */}
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

    {/* ===== Buttons ===== */}

  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 40,
    }}
  >
    {/* Left Side - Back */}
    <Button
      variant="outlined"
      onClick={() => window.history.back()}
    >
      Back
    </Button>

    {/* Right Side - Continue */}
    <Button
      variant="contained"
      color="primary"
    >
      Continue
    </Button>
  </div>
      </div>
    </DashboardLayout>
  );
}
