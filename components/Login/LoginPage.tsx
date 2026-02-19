// import React from 'react'
// import Router from 'next/router'
// import Button from '@material-ui/core/Button'
// import TextField from '@material-ui/core/TextField'
// import Paper from '@material-ui/core/Paper'
// import Typography from '@material-ui/core/Typography'

// interface State {
//   email: string
//   password: string
//   error: string | null
//   loading: boolean
// }

// class LoginPage extends React.Component<{}, State> {
//   state: State = {
//     email: '',
//     password: '',
//     error: null,
//     loading: false
//   }

//   handleChange = (name: keyof State) => (
//     event: React.ChangeEvent<HTMLInputElement>
//   ) => {
//     this.setState({ [name]: event.target.value } as unknown as Pick<State, keyof State>)
//   }

//   render() {
//     return <div>Login</div>
//   }
// }

// export default LoginPage

import React, { useState } from 'react'
import Router from 'next/router'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Paper from '@material-ui/core/Paper'
import Typography from '@material-ui/core/Typography'
import { Grid, Divider, Card } from '@material-ui/core'

const LoginPage: React.FC = () => {
  // State management using Hooks
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (response.status === 200) {
        // Role-based redirection logic
        if (data.role === 'admin') {
          Router.push('/admin')
        } else {
          Router.push('/dashboard')
        }
      } else {
        setError(data.message || 'Login failed')

      }
    } catch (err) {
      setError('A server error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    // <div style={{ 
    //   display: 'flex', 
    //   justifyContent: 'center', 
    //   alignItems: 'center', 
    //   height: '100vh',
    //   backgroundColor: '#f5f5f5' 
    // }}>
    //   <Paper style={{ padding: '40px', width: '100%', maxWidth: '400px' }}>
    //     <Typography variant="headline" align="center" gutterBottom>
    //       Sign In
    //     </Typography>

    //     <form onSubmit={handleLogin}>
    //       <TextField
    //         label="Email Address"
    //         fullWidth
    //         margin="normal"
    //         value={email}
    //         onChange={(e) => setEmail(e.target.value)}
    //         disabled={loading}
    //       />
    //       <TextField
    //         label="Password"
    //         type="password"
    //         fullWidth
    //         margin="normal"
    //         value={password}
    //         onChange={(e) => setPassword(e.target.value)}
    //         disabled={loading}
    //       />

    //       {error && (
    //         <Typography color="error" style={{ marginTop: '10px' }}>
    //           {error}
    //         </Typography>
    //       )}

    //       <Button
    //         type="submit"
    //         variant="contained"
    //         color="primary"
    //         fullWidth
    //         style={{ marginTop: '24px', padding: '12px' }}
    //         disabled={loading}
    //       >
    //         {loading ? 'Authenticating...' : 'Login'}
    //       </Button>
    //     </form>
    //     <div style={{ marginTop: '20px', textAlign: 'center' }}>
    //       <Typography variant="body1">
    //         Don't have an account?{' '}
    //         <span 
    //           onClick={() => Router.push('/register')}
    //           style={{ 
    //             color: '#3f51b5', 
    //             cursor: 'pointer', 
    //             fontWeight: 'bold',
    //             textDecoration: 'underline' 
    //           }}
    //         >
    //           Register here
    //         </span>
    //       </Typography>
    //     </div>
    //   </Paper>
    // </div>
    <Grid
      container
      justify="center"
      alignItems="center"
      style={{ minHeight: '100vh', backgroundColor: '#f2f2f2' }}
    >
      <Grid item xs={11} md={10}>
        <Paper elevation={4}>
          {/* Header */}
          <div style={{ padding: 16 }}>
            <Typography variant="title">
              MVSI Customer Support Centre
            </Typography>
            <Typography variant="caption">
              How can we help you today?
            </Typography>
          </div>

          <Divider />

          {/* Main Content */}
          <Grid container>
            {/* Left Side */}
            <Grid
              item
              xs={12}
              md={7}
              style={{ padding: 40, textAlign: 'center' }}
            >
              <Typography variant="headline">
                Welcome to OnBoard!
              </Typography>

              <Typography variant="body1" style={{ marginTop: 20 }}>
                The world’s most powerful onboarding tool.
                We’ll keep you up to date on enhancements
                and notices.
              </Typography>

              <Typography
                variant="caption"
                style={{ marginTop: 20, display: 'block' }}
              >
                Current notices: None
              </Typography>
            </Grid>

            {/* Right Side Login */}
            <Grid
              item
              xs={12}
              md={5}
              style={{ borderLeft: '1px solid #ddd', padding: 40 }}
            >
              <Card style={{ padding: 24 }}>
                <Typography
                  variant="headline"
                  color="primary"
                  gutterBottom
                >
                  Sign in
                </Typography>

                <TextField
                  label="Email"
                  fullWidth
                  required
                  disabled={loading}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  margin="normal"
                />

                <TextField
                  label="Password"
                  type="password"
                  fullWidth
                  required
                  disabled={loading}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  margin="normal"
                />

                {error && (
                  <Typography
                    color="error"
                    variant="caption"
                    style={{ marginTop: 8, display: 'block' }}
                  >
                    {error}
                  </Typography>
                )}

                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  style={{ marginTop: 20 }}
                  disabled={loading}
                  onClick={handleSubmit}
                >
                  {loading ? 'Processing...' : 'SIGN IN'}
                </Button>

                <Button
                  variant="outlined"
                  fullWidth
                  style={{ marginTop: 10 }}
                  disabled={loading}
                  onClick={() => Router.push('/register')}
                >
                  No account? Register here
                </Button>
              </Card>
            </Grid>
          </Grid>

          {/* Footer */}
          <Divider />
          <div style={{ padding: 12, textAlign: 'right' }}>
            <Typography variant="caption">
              Powered by MVSI
            </Typography>
          </div>
        </Paper>
      </Grid>
    </Grid>
  )
}

export default LoginPage