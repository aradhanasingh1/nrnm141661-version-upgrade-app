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
    Button,
    TextField
} from '@material-ui/core'

interface UnderwritingApplication {
    applicationNumber: string
    applicantName: string
    applicantEmail: string
    applicantPhone: string
    amount: number
    currency: string
    purpose: string
    currentStatus: string
    currentStage: string
    underwriting?: {
        status: string
    }
}

interface Props {
    onMenuSelect2: (view: string, applicationNumber: string) => void
    onMenuSelect: (view: string) => void
}

const UnderwritingApplications: React.FC<Props> = ({ onMenuSelect2, onMenuSelect }) => {

    const [applications, setApplications] = useState<UnderwritingApplication[]>([])
    const [searchValue, setSearchValue] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    /* ==============================
       CENTRAL ERROR HANDLER
    ============================== */

    const handleApiError = (err: any) => {

        const apiError = err.response?.data?.error

        if (!apiError) {
            setError("Unexpected server error")
            return
        }

        switch (apiError.code) {
            case "NOT_FOUND":
                setError("Application not found")
                break
            case "SERVER_ERROR":
                onMenuSelect("SERVER_FALLBACK")
                break
            default:
                setError(apiError.message || "Something went wrong")
        }
    }

    /* ==============================
       FETCH UNDERWRITING APPS
    ============================== */

    const fetchUnderwritingApps = async () => {
        try {
            setLoading(true)
            setError(null)

            const res = await axios.get('/api/admin/underwriting-applications')

            if (!res.data.success) {
                setError(res.data.error?.message || "Failed to load applications")
                return
            }

            setApplications(res.data.data)

        } catch (err) {
            handleApiError(err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchUnderwritingApps()
    }, [])

    /* ==============================
       SEARCH FUNCTIONALITY
    ============================== */

    const handleSearch = async () => {

        if (!searchValue.trim()) {
            fetchUnderwritingApps()
            return
        }

        try {
            setLoading(true)
            setError(null)

            const res = await axios.get(
                `/api/application/${searchValue.trim()}`
            )

            if (!res.data.success) {
                setError(res.data.error?.message || "Search failed")
                setApplications([])
                return
            }

            const app = res.data.data

            if (
                app.currentStage === 'UNDERWRITING' &&
                app.underwriting?.status === 'SUBMITTED'
            ) {
                setApplications([app])
            } else {
                setApplications([])
                setError("Application is not in UNDERWRITING SUBMITTED stage")
            }

        } catch (err) {
            handleApiError(err)
            setApplications([])
        } finally {
            setLoading(false)
        }
    }

    /* ==============================
       RENDER
    ============================== */

    return (
        <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

            <Typography variant="headline" gutterBottom>
                Underwriting Applications
            </Typography>

            {/* SEARCH BAR */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <TextField
                    label="Application Number"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    disabled={loading}
                />

                <Button
                    variant="contained"
                    color="primary"
                    onClick={handleSearch}
                    disabled={loading}
                >
                    {loading ? "Searching..." : "Search"}
                </Button>

                <Button
                    variant="outlined"
                    onClick={fetchUnderwritingApps}
                    disabled={loading}
                >
                    Reset
                </Button>
            </div>

            {error && (
                <Typography color="error" style={{ marginBottom: 16 }}>
                    {error}
                </Typography>
            )}

            {loading && (
                <Typography style={{ marginBottom: 16 }}>
                    Loading applications...
                </Typography>
            )}

            <Table>
                <TableHead>
                    <TableRow>
                        <TableCell>Application #</TableCell>
                        <TableCell>Name</TableCell>
                        <TableCell>Email</TableCell>
                        <TableCell>Phone</TableCell>
                        <TableCell>Amount</TableCell>
                        <TableCell>Purpose</TableCell>
                        <TableCell>Status</TableCell>
                    </TableRow>
                </TableHead>

                <TableBody>
                    {applications.length > 0 ? (
                        applications.map(app => (
                            <TableRow
                                key={app.applicationNumber}
                                hover
                                style={{ cursor: 'pointer' }}
                                onClick={() =>
                                    onMenuSelect2(
                                        'UNDERWRITING_APP_REJ',
                                        app.applicationNumber
                                    )
                                }
                            >
                                <TableCell>{app.applicationNumber}</TableCell>
                                <TableCell>{app.applicantName}</TableCell>
                                <TableCell>{app.applicantEmail}</TableCell>
                                <TableCell>{app.applicantPhone}</TableCell>
                                <TableCell>{app.amount} {app.currency}</TableCell>
                                <TableCell>{app.purpose}</TableCell>
                                <TableCell>{app.underwriting?.status}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                        !loading && (
                            <TableRow>
                                <TableCell colSpan={7} align="center" style={{ padding: '30px' }}>
                                    <Typography color="textSecondary">
                                        No underwriting applications found.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )
                    )}
                </TableBody>

            </Table>

        </Paper>
    )
}

export default UnderwritingApplications
