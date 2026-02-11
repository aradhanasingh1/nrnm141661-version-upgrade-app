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

const LoginPage: React.FC = () => {
  // State management using Hooks
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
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
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      backgroundColor: '#f5f5f5' 
    }}>
      <Paper style={{ padding: '40px', width: '100%', maxWidth: '400px' }}>
        <Typography variant="headline" align="center" gutterBottom>
          Sign In
        </Typography>

        <form onSubmit={handleLogin}>
          <TextField
            label="Email Address"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />

          {error && (
            <Typography color="error" style={{ marginTop: '10px' }}>
              {error}
            </Typography>
          )}

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            style={{ marginTop: '24px', padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : 'Login'}
          </Button>
        </form>
        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <Typography variant="body1">
            Don't have an account?{' '}
            <span 
              onClick={() => Router.push('/register')}
              style={{ 
                color: '#3f51b5', 
                cursor: 'pointer', 
                fontWeight: 'bold',
                textDecoration: 'underline' 
              }}
            >
              Register here
            </span>
          </Typography>
        </div>
      </Paper>
    </div>
  )
}

export default LoginPage