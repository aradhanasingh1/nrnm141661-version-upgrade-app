import React from 'react'
import { Paper, Typography, Button } from '@material-ui/core'
import ErrorOutlineIcon from '@material-ui/icons/ErrorOutline'

interface Props {
  message?: string
}

class FallbackError extends React.Component<Props> {
  reload = () => {
    window.location.reload()
  }

  goHome = () => {
    window.location.href = '/applications'
  }

  render() {
    return (
      <div
        style={{
          minHeight: '50vh',
          background: 'linear-gradient(135deg, #f4f6f8, #e3f2fd)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Paper
          elevation={4}
          style={{
            padding: 40,
            width: 500,
            textAlign: 'center',
            borderRadius: 12
          }}
        >
          <ErrorOutlineIcon
            style={{
              fontSize: 70,
              color: '#f44336',
              marginBottom: 20
            }}
          />

          <Typography
            variant="title"
            style={{ fontWeight: 600, marginBottom: 12 }}
          >
            Something went wrong
          </Typography>

          <Typography
            variant="body1"
            style={{ marginBottom: 30, color: '#555' }}
          >
            {this.props.message ||
              'Server is temporarily unavailable. Please try again later.'}
          </Typography>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant="outlined"
              color="primary"
              onClick={this.goHome}
            >
              Go Home
            </Button>

            <Button
              variant="contained"
              style={{ background: '#f44336', color: '#fff' }}
              onClick={this.reload}
            >
              Retry
            </Button>
          </div>
        </Paper>
      </div>
    )
  }
}

export default FallbackError
