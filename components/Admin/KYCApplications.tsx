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
    info: {
        dob: string
        panNumber: string
        employmentType: string
        monthlyIncome: number
    }
    kyc: {
        idType: string
        idNumber: string
        address: string
        status: string
    }
}

interface Props {
    onMenuSelect2: (view: string, applicationNumber: string) => void
}

const KYCApplications: React.FC<Props> = ({ onMenuSelect2 }) => {

    const [applications, setApplications] = useState<KycApplication[]>([])
    const [searchValue, setSearchValue] = useState('')
    const [error, setError] = useState('')

    const fetchKycApplications = async () => {
        try {
            const res = await axios.get('/api/admin/kyc-applications')
            setApplications(res.data)
            setError('')
        } catch (err) {
            setError('Failed to load KYC applications')
        }
    }

    useEffect(() => {
        fetchKycApplications()
    }, [])

    const handleSearch = async () => {

        if (!searchValue.trim()) {
            fetchKycApplications()
            return
        }

        try {
            const res = await axios.get(
                `/api/application/${searchValue.trim()}`
            )

            // Only show if it's in KYC stage
            if (
                res.data.currentStage === 'KYC' &&
                res.data.kyc?.status === 'SUBMITTED'
            ) {
                setApplications([res.data])
                setError('')
            } else {
                setApplications([])
                setError('Application is not in KYC submitted stage')
            }

        } catch (err) {
            setApplications([])
            setError('Application not found')
        }
    }

    return (
        <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

            <Typography variant="title" gutterBottom>
                KYC Applications
            </Typography>

            {/* 🔍 Search Bar */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <TextField
                    label="Application Number"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                />
                <Button
                    variant="contained"
                    color="primary"
                    onClick={handleSearch}
                >
                    Search
                </Button>
                <Button
                    variant="outlined"
                    onClick={fetchKycApplications}
                >
                    Reset
                </Button>
            </div>

            {error && (
                <Typography color="error" style={{ marginBottom: 16 }}>
                    {error}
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
                    {applications.map(app => (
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
                    ))}
                </TableBody>
            </Table>

        </Paper>
    )
}

export default KYCApplications
