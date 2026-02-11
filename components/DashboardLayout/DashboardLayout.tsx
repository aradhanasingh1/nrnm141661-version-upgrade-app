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

import CreateApplication from '../application/CreateApplication'
import ViewApplications from '../application/ViewApplications'

interface Props {
  children: React.ReactNode;
  role: string; // 'admin' or 'user'
}

const DashboardLayout: React.FC<Props> = ({ children, role }) => {
   const [open, setOpen] = useState(false);
   const [currentView, setCurrentView] = useState('')
  const drawerWidth = 240;

  const onMenuSelect = (viewName: string) => {
    setCurrentView(viewName)
  }

  const renderContent = () => {
    switch (currentView) {
      case 'CREATE_APP':
        return <CreateApplication />
      case 'VIEW_APP':
        return <ViewApplications />
      case 'OVERVIEW':
      default:
        return <div>Welcome to the Dashboard</div>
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
      {/* Navbar - Full Width */}
      <AppBar position="fixed" style={{ zIndex: 1300 }}>
        <Toolbar style={{ justifyContent: 'space-between' }}>
          <Typography variant="title" color="inherit">
            My Application
          </Typography>
          <Button color="inherit" onClick={handleLogout}>Logout</Button>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Drawer
        variant="permanent"
        style={{ width: drawerWidth }}
        PaperProps={{ style: { width: drawerWidth, paddingTop: '64px' } }}
      >
        <List>
          <ListItem button onClick={() => Router.push(role === 'admin' ? '/admin' : '/dashboard')}>
            <ListItemText primary="Dashboard" />
          </ListItem>
          <Divider />
          
          {/* Conditional Menu Items based on Role */}
          {role === 'admin' ? (
            <React.Fragment>
              <ListItem button>
                <ListItemText primary="User Management" />
              </ListItem>
              <ListItem button>
                <ListItemText primary="Admin Settings" />
              </ListItem>
            </React.Fragment>
          ) : (
            <List>
              <ListItem button onClick={() => setOpen(!open)}>
                <ListItemText primary="Applications" />
              </ListItem>

              {open && (
                <>
                  <ListItem button onClick={() => onMenuSelect('CREATE_APP')}>
                    <ListItemText primary="Create Application" />
                  </ListItem>
                  <ListItem button onClick={() => onMenuSelect('VIEW_APP')}>
                    <ListItemText primary="View Applications" />
                  </ListItem>
                </>
              )}

            </List>
          )}
        </List>
      </Drawer>

      {/* Main Content Rendering Area */}
      <main style={{ 
        flexGrow: 1, 
        padding: '24px', 
        marginTop: '64px', 
        minHeight: '100vh', 
        backgroundColor: '#fafafa' 
      }}>
        {children}
        {renderContent()}
      </main>
    </div>
  )
}

export default DashboardLayout