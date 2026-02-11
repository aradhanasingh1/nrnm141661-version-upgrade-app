import React from 'react'
import DashboardLayout from '../DashboardLayout/DashboardLayout'
import Typography from '@material-ui/core/Typography'
import Paper from '@material-ui/core/Paper'

const AdminDashboard: React.FC = () => {
  return (
    <DashboardLayout role="admin">
      <Paper style={{ padding: '20px' }}>
        <Typography variant="headline">Admin Dashboard</Typography>
        <Typography variant="body1" style={{ marginTop: '10px' }}>
          This content is only visible to users with the <b>Admin</b> role.
        </Typography>
      </Paper>
    </DashboardLayout>
  )
}

export default AdminDashboard