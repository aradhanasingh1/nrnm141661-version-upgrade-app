import React from "react"
import Router, { withRouter } from "next/router"
import withRole from "../../components/withRole"
import AppLayout from "../../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"

class DecisionStep extends React.Component<any> {
  render() {
    const id = this.props.router?.query?.id

    return (
      <AppLayout title="Decision Step">
        <Button onClick={() => Router.push(`/applications/detail?id=${id}`)}>
          ← Back to Detail
        </Button>

        <Paper style={{ padding: 20, marginTop: 16, borderRadius: 12 }}>
          <Typography variant="title" style={{ fontWeight: 700 }}>
            Decision Step (Day 7)
          </Typography>

          <Typography style={{ marginTop: 12, color: "#555" }}>
            Application ID: <b>{id}</b>
          </Typography>

          <Typography style={{ marginTop: 14, color: "#666" }}>
            This is a placeholder page.
            <br />
            On Day 7 we will build approve/reject UI here.
          </Typography>
        </Paper>
      </AppLayout>
    )
  }
}

export default withRole(withRouter(DecisionStep), [
  "USER",
  "UNDERWRITER",
  "ADMIN"
])
