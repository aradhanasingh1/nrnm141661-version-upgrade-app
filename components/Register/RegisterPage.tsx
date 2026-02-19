import React, { useState } from 'react'
// FIX 1: Import Router as a default export (no curly braces)
import Router from 'next/router' 
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Paper from '@material-ui/core/Paper'
import Typography from '@material-ui/core/Typography'
import MenuItem from '@material-ui/core/MenuItem'

const RegisterPage: React.FC = () => {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [role, setRole] = useState('user') 
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, role })
            })
            
            const data = await response.json()

            if (response.status === 201) {
                alert('Registration successful! Please sign in.')
                // FIX 2: Push to '/' instead of '/index'
                Router.push('/') 
            } else {
                setError(data.message || 'Registration failed')
            }
        } catch (err) {
            console.error(err) // Log the actual error to your console
            setError('Connection to server failed.')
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
                    Create Account
                </Typography>

                <form onSubmit={handleRegister}>
                    <TextField
                        label="Email Address"
                        fullWidth
                        margin="normal"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                        required
                    />
                    <TextField
                        label="Password"
                        type="password"
                        fullWidth
                        margin="normal"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        required
                    />

                    <TextField
                        select
                        label="Select Role"
                        fullWidth
                        margin="normal"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        disabled={loading}
                    >
                        <MenuItem value="user">Standard User</MenuItem>
                        <MenuItem value="admin">Administrator</MenuItem>
                    </TextField>

                    {error && (
                        <Typography color="error" style={{ marginTop: '10px' }} align="center">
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
                        {loading ? 'Creating Account...' : 'Register'}
                    </Button>

                    <Button
                        fullWidth
                        style={{ marginTop: '10px' }}
                        // FIX 3: Also update the manual click listener
                        onClick={() => Router.push('/')}
                    >
                        Already have an account? Login
                    </Button>
                </form>
            </Paper>
        </div>
    )
}

export default RegisterPage