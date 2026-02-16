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
    underwriting: {
        income: number
        expenses: number
        creditScore: number
        status: string
    }
}

interface Props {
    onMenuSelect2: (view: string, applicationNumber: string) => void
}

const UnderwritingApplications: React.FC<Props> = ({ onMenuSelect2 }) => {

    const [applications, setApplications] = useState<KycApplication[]>([])
    const [searchValue, setSearchValue] = useState('')
    const [error, setError] = useState('')

    const fetchUnderwritingApplications = async () => {
        try {
            const res = await axios.get('/api/admin/underwriting-applications')
            setApplications(res.data)
            setError('')
        } catch (err) {
            setError('Failed to load Underwriting applications')
        }
    }

    useEffect(() => {
        fetchUnderwritingApplications()
    }, [])

    const handleSearch = async () => {

        if (!searchValue.trim()) {
            fetchUnderwritingApplications()
            return
        }

        try {
            const res = await axios.get(
                `/api/application/${searchValue.trim()}`
            )

            // Only show if it's in Underwriting stage
            if (
                res.data.currentStage === 'UNDERWRITING' &&
                res.data.underwriting?.status === 'SUBMITTED'
            ) {
                setApplications([res.data])
                setError('')
            } else {
                setApplications([])
                setError('Application is not in Underwriting submitted stage')
            }

        } catch (err) {
            setApplications([])
            setError('Application not found')
        }
    }

    return (
        <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

            <Typography variant="title" gutterBottom>
                Underwriting Applications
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
                    onClick={fetchUnderwritingApplications}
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
                        <TableCell>Income</TableCell>
                        <TableCell>Expenses</TableCell>
                        <TableCell>Credit Score</TableCell>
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
                            <TableCell>{app.underwriting?.income}</TableCell>
                            <TableCell>{app.underwriting?.expenses}</TableCell>
                            <TableCell>{app.underwriting?.creditScore}</TableCell>
                            <TableCell>{app.underwriting?.status}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

        </Paper>
    )
}

export default UnderwritingApplications
