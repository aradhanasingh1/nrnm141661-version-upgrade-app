// import React from 'react'
// import { Paper, Typography } from '@material-ui/core'


// const ApplicationAppRej: React.FC = () => {
//     return (
//         <Paper style={{ padding: 24 }}>
//             <Typography variant="headline" gutterBottom>
//                 Application Approve Rejected    
//             </Typography>
//         </Paper>    
//     )
// }

// export default ApplicationAppRej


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
    TextField,
    Tab
} from '@material-ui/core'

interface DecisionApplication {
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

const ApplicationDecision: React.FC<Props> = ({ onMenuSelect2 }) => {

    const [applications, setApplications] = useState<DecisionApplication[]>([])
    const [searchValue, setSearchValue] = useState('')
    const [error, setError] = useState('')

    const fetchDecisionApplications = async () => {
        try {
            const res = await axios.get('/api/admin/decision-applications')
            setApplications(res.data)
            setError('')
        } catch (err) {
            setError('Failed to load Decision applications')
        }
    }

    useEffect(() => {
        fetchDecisionApplications()
    }, [])

    const handleSearch = async () => {

        if (!searchValue.trim()) {
            fetchDecisionApplications()
            return
        }

        try {
            const res = await axios.get(
                `/api/application/${searchValue.trim()}`
            )

            // Only show if it's in Decision stage
            if (
                res.data.currentStage === 'DECISION' &&
                res.data.underwriting?.status === 'APPROVED'
            ) {
                setApplications([res.data])
                setError('')
            } else {
                setApplications([])
                setError('Application is not in Decision stage or not approved')
            }

        } catch (err) {
            setApplications([])
            setError('Application not found')
        }
    }

    return (
        <Paper style={{ padding: 24, width: '100%', overflowX: 'auto' }}>

            <Typography variant="title" gutterBottom>
            Application Decision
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
                    onClick={fetchDecisionApplications}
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
                        <TableCell>KYC Status</TableCell>
                        <TableCell>Underwriting Status</TableCell>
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
                                    'DECISION_DETAIL',
                                    app.applicationNumber
                                )
                            }
                        >
                            <TableCell>{app.applicationNumber}</TableCell>
                            <TableCell>{app.applicantName}</TableCell>
                            <TableCell>{app.applicantEmail}</TableCell>
                            <TableCell>{app.applicantPhone}</TableCell>
                            <TableCell>{app.amount} {app.currency}</TableCell>
                            <TableCell>{app.kyc.status}</TableCell>
                            <TableCell>{app.underwriting.status}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

        </Paper>
    )
}

export default ApplicationDecision
