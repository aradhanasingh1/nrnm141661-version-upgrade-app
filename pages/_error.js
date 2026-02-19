import React from "react";
import { Typography, Paper } from "@material-ui/core";

const ErrorPage = () => {
  return (
    <Paper style={{ padding: 40, textAlign: "center" }}>
      <Typography variant="headline">Server Error (500)</Typography>

      <Typography style={{ marginTop: 20 }}>Please try again later.</Typography>
    </Paper>
  );
};

export default ErrorPage;
