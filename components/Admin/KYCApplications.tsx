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

interface KycApplication {
    applicationNumber: string
    applicantName: string
    applicantEmail: string
    applicantPhone: string
    amount: number
    currency: string
    applicationType: string
    purpose: string
    currentStatus: string
    currentStage: string
    kyc?: {
        idType: string
        idNumber: string
        address: string
        status: string
    }
}

interface Props {
    onMenuSelect2: (view: string, applicationNumber: string) => void
    onMenuSelect: (view: string) => void
}

const KYCApplications: React.FC<Props> = ({ onMenuSelect2, onMenuSelect }) => {

    const [applications, setApplications] = useState<KycApplication[]>([])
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
       FETCH KYC APPLICATIONS
    ============================== */

    const fetchKycApplications = async () => {
        try {
            setLoading(true)
            setError(null)

            const res = await axios.get('/api/admin/kyc-applications')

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
        fetchKycApplications()
    }, [])

    /* ==============================
       SEARCH BY APPLICATION NUMBER
    ============================== */

    const handleSearch = async () => {

        if (!searchValue.trim()) {
            fetchKycApplications()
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
                app.currentStage === 'KYC' &&
                app.kyc?.status === 'SUBMITTED'
            ) {
                setApplications([app])
            } else {
                setApplications([])
                setError("Application is not in KYC SUBMITTED stage")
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

            <Typography variant="title" gutterBottom>
                KYC Applications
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
                    onClick={fetchKycApplications}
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
                        <TableCell>ID Type</TableCell>
                        <TableCell>ID Number</TableCell>
                        <TableCell>Address</TableCell>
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
                                        'KYC_APP_REJ',
                                        app.applicationNumber
                                    )
                                }
                            >
                                <TableCell>{app.applicationNumber}</TableCell>
                                <TableCell>{app.applicantName}</TableCell>
                                <TableCell>{app.applicantEmail}</TableCell>
                                <TableCell>{app.applicantPhone}</TableCell>
                                <TableCell>{app.amount} {app.currency}</TableCell>
                                <TableCell>{app.kyc?.idType}</TableCell>
                                <TableCell>{app.kyc?.idNumber}</TableCell>
                                <TableCell>{app.kyc?.address}</TableCell>
                                <TableCell>{app.kyc?.status}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                        !loading && (
                            <TableRow>
                                <TableCell colSpan={9} align="center" style={{ padding: '30px' }}>
                                    <Typography color="textSecondary">
                                        No KYC applications found.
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

export default KYCApplications
