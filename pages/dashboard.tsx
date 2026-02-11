import React from 'react';
import DashboardLayout from '../components/DashboardLayout/DashboardLayout';
import Typography from '@material-ui/core/Typography';

const UserPage = () => {
  return (
    <DashboardLayout role="user">
       <Typography variant="headline">User Dashboard</Typography>
       <Typography>Welcome to your standard user panel.</Typography>
    </DashboardLayout>
  );
};

export default UserPage;