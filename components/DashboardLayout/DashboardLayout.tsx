import React, { useState } from 'react'
import Router from 'next/router'
import AppBar from '@material-ui/core/AppBar'
import Toolbar from '@material-ui/core/Toolbar'
import Typography from '@material-ui/core/Typography'
import Button from '@material-ui/core/Button'
import Drawer from '@material-ui/core/Drawer'
import List from '@material-ui/core/List'
import ListItem from '@material-ui/core/ListItem'
import ListItemText from '@material-ui/core/ListItemText'
import Divider from '@material-ui/core/Divider'

// Import your sub-components
import CreateApplication from '../application/CreateApplication'
import ViewApplications from '../application/ViewApplications'
import ApplicationDetailandStepper from '../application/ApplicationDetailandStepper';
import UserManagement from '../Admin/UserManagement'
import KYCApplications from '../Admin/KYCApplications'
import KycComplete from '../Admin/KycComplete'
import UnderwritingApplications from '../Admin/UnderwritingApplications'
import UnderwritingComplete from '../Admin/UnderwritingComplete'
import ApplicationDecision from '../Admin/ApplicationDecision'
import ApplicationAppRej from '../Admin/ApplicationAppRej'
import AuditTrail from '../application/AuditTrail'
import ServerErrorFallback from '../utils/ServerErrorFallback'

console.log('underwriting --------->', UnderwritingApplications);


interface Props {
  children: React.ReactNode;
  role: string;
}

const DashboardLayout: React.FC<Props> = ({ children, role }) => {
  const [open, setOpen] = useState(false);
  const [currentView, setCurrentView] = useState('')
  const [applicationNumber, setApplicationNumber] = useState<string | null>(null)

  const drawerWidth = 240;

  const onMenuSelect = (viewName: string) => {
    console.log("Menu selected:", viewName);
    setCurrentView(viewName)
  }

  const onMenuSelect2 = (viewName: string, applicationNumber: string) => {
    setCurrentView(viewName)
    setApplicationNumber(applicationNumber)
  }

  const resetToHome = () => {
    setCurrentView('')
  }

  const renderContent = () => {
    // If currentView is empty string (default), show the dashboard children
    if (currentView === '') {
      return children;
    }

    switch (currentView) {
      case 'CREATE_APP':
        return <CreateApplication onMenuSelect={onMenuSelect} />;
      case 'VIEW_APP':
        return <ViewApplications onMenuSelect={onMenuSelect} onMenuSelect2={onMenuSelect2} />;
      case 'USER_MGMT':
        return <UserManagement onMenuSelect={onMenuSelect} />;
      case 'KYC_APPLICATIONS':
        return <KYCApplications onMenuSelect2={onMenuSelect2} onMenuSelect={onMenuSelect} />;
      case 'APP_DETAIL':
        return <ApplicationDetailandStepper onMenuSelect={onMenuSelect} applicationNumber={applicationNumber!} />;
      case 'KYC_APP_REJ':
        return <KycComplete applicationNumber={applicationNumber!} onMenuSelect={onMenuSelect} />;
      case 'UNDERWRITING':
        return <UnderwritingApplications onMenuSelect2={onMenuSelect2} onMenuSelect={onMenuSelect} />;
      case 'UNDERWRITING_APP_REJ':
        return <UnderwritingComplete applicationNumber={applicationNumber!} onMenuSelect={onMenuSelect} />;
      case 'APPLICATION_DECISION':
        return <ApplicationDecision onMenuSelect2={onMenuSelect2} onSelectMenu={onSelectMenu} />;
      case 'DECISION_DETAIL':
        return <ApplicationAppRej applicationNumber={applicationNumber!} onMenuSelect={onMenuSelect} />;
      case 'AUDIT_TRAIL':
        return <AuditTrail applicationNumber={applicationNumber} onMenuSelect={onMenuSelect} />
      case 'SERVER_FALLBACK':
        return <ServerErrorFallback onMenuSelect={onMenuSelect} />
      default:
        return children;
    }
  }

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.status === 200) {
        Router.push('/index');
      }
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  return (
    <div style={{ display: 'flex' }}>
      {/* 1. Navbar */}
      <AppBar position="fixed" style={{ zIndex: 1300 }}>
        <Toolbar style={{ justifyContent: 'space-between' }}>
          <Typography variant="title" color="inherit">
            Application Portal
          </Typography>
          <Button color="inherit" onClick={handleLogout}>Logout</Button>
        </Toolbar>
      </AppBar>

      {/* 2. Sidebar */}
      <Drawer
        variant="permanent"
        style={{ width: drawerWidth }}
        PaperProps={{ style: { width: drawerWidth, paddingTop: '64px' } }}
      >
        <List>
          {/* Dashboard Home Button - Resets the view */}
          <ListItem button onClick={resetToHome}>
            <ListItemText primary="Main Dashboard" />
          </ListItem>
          <Divider />

          {/* Role-Based Sidebar Navigation */}
          {role === 'admin' ? (
            <React.Fragment>
              <ListItem button onClick={() => onMenuSelect('USER_MGMT')}>
                <ListItemText primary="User Management" />
              </ListItem>
              <ListItem button onClick={() => onMenuSelect('KYC_APPLICATIONS')}>
                <ListItemText primary="KYC Applications" />
              </ListItem>
              <ListItem button onClick={() => onMenuSelect('UNDERWRITING')}>
                <ListItemText primary="Underwriting Applications" />
              </ListItem>
              <ListItem button onClick={() => onMenuSelect('APPLICATION_DECISION')}>
                <ListItemText primary="Application Decision" />
              </ListItem>
            </React.Fragment>
          ) : (
            <React.Fragment>
              {/* Dropdown Menu for User Applications */}
              <ListItem button onClick={() => onMenuSelect('VIEW_APP')}>
                <ListItemText primary="Applications" />
              </ListItem>
            </React.Fragment>
          )}
        </List>
      </Drawer>

      {/* 3. Main Content Rendering Area */}
      <main style={{
        flexGrow: 1,
        padding: '24px',
        marginTop: '64px',
        minHeight: '100vh',
        backgroundColor: '#fafafa'
      }}>
        {/* We ONLY render the content returned by the switch method */}
        {renderContent()}
      </main>
    </div>
  )
}

export default DashboardLayout