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

interface Props {
  children: React.ReactNode;
  role: string; // 'admin' or 'user'
}

const DashboardLayout: React.FC<Props> = ({ children, role }) => {
  const drawerWidth = 240;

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
            <React.Fragment>
              <ListItem button>
                <ListItemText primary="My Profile" />
              </ListItem>
              <ListItem button>
                <ListItemText primary="My Activity" />
              </ListItem>
            </React.Fragment>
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
      </main>
    </div>
  )
}

export default DashboardLayout