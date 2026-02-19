import React, { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Paper,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  Button
} from '@material-ui/core'

interface User {
  email: string
  role: string
  createdAt: string
}

interface Props {
  onMenuSelect: (view: string) => void
}

const UserManagement: React.FC<Props> = ({ onMenuSelect }) => {

  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [searchValue, setSearchValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  /* ==============================
     FETCH USERS
  ============================== */

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await axios.get('/api/admin/users')

      if (!res.data.success) {
        setError(res.data.error?.message || "Failed to load users")
        return
      }

      setUsers(res.data.data)
      setFilteredUsers(res.data.data)

    } catch (err: any) {

      const apiError = err.response?.data?.error

      if (apiError) {
        setError(apiError.message)
      } else {
        setError("Unexpected server error")
      }

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  /* ==============================
     SEARCH (CLIENT SIDE)
  ============================== */

  const handleSearch = () => {

    if (!searchValue.trim()) {
      setFilteredUsers(users)
      return
    }

    const filtered = users.filter(user =>
      user.email.toLowerCase().includes(searchValue.toLowerCase())
    )

    setFilteredUsers(filtered)
  }

  /* ==============================
     RENDER
  ============================== */

  return (
    <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

      <Typography variant="title" gutterBottom>
        User Management
      </Typography>

      {/* SEARCH SECTION */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>

        <TextField
          label="Search by Email"
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
          disabled={loading}
        />

        <Button
          variant="contained"
          color="primary"
          onClick={handleSearch}
          disabled={loading}
        >
          Search
        </Button>

        <Button
          variant="outlined"
          onClick={() => {
            setSearchValue('')
            setFilteredUsers(users)
          }}
          disabled={loading}
        >
          Reset
        </Button>

        <Button
          variant="outlined"
          onClick={() => onMenuSelect('')}
          disabled={loading}
        >
          Back
        </Button>

      </div>

      {error && (
        <Typography color="error" style={{ marginBottom: 16 }}>
          {error}
        </Typography>
      )}

      {loading && (
        <Typography style={{ marginBottom: 16 }}>
          Loading users...
        </Typography>
      )}

      {/* USERS TABLE */}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Email</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Created At</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {filteredUsers.map(user => (
            <TableRow key={user.email}>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.role}</TableCell>
              <TableCell>
                {new Date(user.createdAt).toLocaleString()}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

    </Paper>
  )
}

export default UserManagement
