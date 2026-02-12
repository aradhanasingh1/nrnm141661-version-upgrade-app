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
  const [searchValue, setSearchValue] = useState('')
  const [error, setError] = useState('')

  const fetchUsers = async () => {
    try {
      const res = await axios.get('/api/admin/users')
      setUsers(res.data)
      setError('')
    } catch (err) {
      setError('Failed to load users')
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleSearch = () => {
    if (!searchValue.trim()) {
      fetchUsers()
      return
    }

    const filtered = users.filter(user =>
      user.email.toLowerCase().includes(searchValue.toLowerCase())
    )

    setUsers(filtered)
  }

  return (
    <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

      <Typography variant="title" gutterBottom>
        User Management
      </Typography>

      {/* Search Section
      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        <TextField
          label="Search by Email"
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
        />

        <Button
          variant="contained"
          color="primary"
          onClick={handleSearch}
        >
          Search
        </Button> */}

        {/* <Button
          variant="outlined"
          onClick={fetchUsers}
        >
          Reset
        </Button> */}

        {/* <Button
          variant="outlined"
          onClick={() => onMenuSelect('DASHBOARD')}
        >
          Back
        </Button> */}
      {/* </div> */}

      {error && (
        <Typography color="error" style={{ marginBottom: 16 }}>
          {error}
        </Typography>
      )}

      {/* Users Table */}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Email</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Created At</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {users.map(user => (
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
