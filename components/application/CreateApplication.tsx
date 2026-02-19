import React, { useState, useEffect } from 'react'
import axios from 'axios'
import ApplicationType from '../../server/types/ApplicationType'
import PurposeType from '../../server/types/PurposeType'
import CurrencyType from '../../server/types/CurrencyType'
import { CircularProgress, Snackbar } from '@material-ui/core'


import {
    Paper,
    Typography,
    TextField,
    Button,
    MenuItem
} from '@material-ui/core'

interface Props {
    onMenuSelect: (view: string) => void;
}

const CreateApplication: React.FC<Props> = ({ onMenuSelect }) => {

    const [name, setName] = useState('')
    const [amount, setAmount] = useState('')
    const [applicantEmail, setApplicantEmail] = useState('')
    const [applicantPhone, setApplicantPhone] = useState('')
    const [applicationType, setApplicationType] = useState<ApplicationType>(
        ApplicationType.PERSONAL
    )
    const [purpose, setPurpose] = useState<PurposeType>(PurposeType.HOME_RENOVATION)
    const [purposeDescription, setPurposeDescription] = useState('')
    const [currency, setCurrency] = useState<CurrencyType>(CurrencyType.INR)

    const [loading, setLoading] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [snackbarOpen, setSnackbarOpen] = useState(false)


    const submit = async () => {

        // ✅ Basic Frontend Validation
        if (!name.trim()) return setErrorMessage("Applicant name is required")
        if (!applicantEmail.trim()) return setErrorMessage("Email is required")
        if (!applicantPhone.trim()) return setErrorMessage("Phone is required")
        if (!amount || Number(amount) <= 0) return setErrorMessage("Amount must be greater than 0")


        setErrorMessage(null)
        setLoading(true)

        try {
            const response = await axios.post('/api/application/create', {
                applicantName: name,
                applicantEmail,
                applicantPhone,
                amount: Number(amount),
                currency,
                applicationType,
                purpose,
                purposeDescription
            })

            // ✅ Because backend wraps inside successResponse
            if (!response.data.success) {
                setErrorMessage(response.data.error?.message || "Unexpected error")
                return
            }

            const appNumber = response.data.data.applicationNumber

            alert(
                `Application created successfully! Your application number is ${appNumber}`
            )

            onMenuSelect('VIEW_APP')

        } catch (err: any) {

            const apiError = err.response?.data?.error

            if (!apiError) {
                setErrorMessage("Unexpected server error")
                return
            }

            switch (apiError.code) {

                case "VALIDATION_ERROR":
                    setErrorMessage(`Validation Error: ${apiError.message}`)
                    break

                case "STAGE_MISMATCH":
                    setErrorMessage("Invalid stage transition.")
                    break

                case "NOT_FOUND":
                    setErrorMessage("Application not found.")
                    break

                case "SERVER_ERROR":
                    if (err.response?.status === 500) {
                        onMenuSelect('SERVER_FALLBACK')
                        return
                    }
                    break

                default:
                    setErrorMessage(apiError.message || "Something went wrong")
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (errorMessage) {
            setSnackbarOpen(true)
        }
    }, [errorMessage])

    return (
        <Paper style={{ padding: 24, width: '100%', position: 'relative' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Typography variant="title">
                    Create Application
                </Typography>

                <Button onClick={() => onMenuSelect('VIEW_APP')}>
                    Back to List
                </Button>
            </div>

            {/* ✅ LOADING OVERLAY */}
            {loading && (
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(255,255,255,0.7)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 10
                }}>
                    <CircularProgress size={32} />
                    <Typography style={{ marginTop: 12 }}>
                        Creating application...
                    </Typography>
                </div>
            )}

            {/* Snackbar */}
            <Snackbar
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                open={snackbarOpen}
                autoHideDuration={4000}
                onClose={() => setSnackbarOpen(false)}
                message={<span>{errorMessage}</span>}
            />

            {/* Form Fields */}

            <TextField
                select
                label="Application Type"
                fullWidth
                margin="normal"
                value={applicationType}
                onChange={e =>
                    setApplicationType(e.target.value as ApplicationType)
                }
            >
                <MenuItem value={ApplicationType.PERSONAL}>Personal</MenuItem>
                <MenuItem value={ApplicationType.BUSINESS}>Business</MenuItem>
            </TextField>

            <TextField
                label="Applicant Name"
                fullWidth
                margin="normal"
                value={name}
                onChange={e => setName(e.target.value)}
            />

            <TextField
                label="Applicant Email"
                fullWidth
                margin="normal"
                value={applicantEmail}
                onChange={e => setApplicantEmail(e.target.value)}
            />

            <TextField
                label="Applicant Phone"
                fullWidth
                margin="normal"
                value={applicantPhone}
                onChange={e => setApplicantPhone(e.target.value)}
            />

            <TextField
                label="Amount"
                fullWidth
                margin="normal"
                value={amount}
                onChange={e => setAmount(e.target.value)}
            />

            <TextField
                select
                label="Currency"
                fullWidth
                margin="normal"
                value={currency}
                onChange={e =>
                    setCurrency(e.target.value as CurrencyType)
                }
            >
                <MenuItem value={CurrencyType.INR}>INR (₹)</MenuItem>
            </TextField>

            <TextField
                select
                label="Purpose"
                fullWidth
                margin="normal"
                value={purpose}
                onChange={e =>
                    setPurpose(e.target.value as PurposeType)
                }
            >
                <MenuItem value={PurposeType.HOME_RENOVATION}>Home Renovation</MenuItem>
                <MenuItem value={PurposeType.EDUCATION}>Education</MenuItem>
                <MenuItem value={PurposeType.MEDICAL}>Medical</MenuItem>
                <MenuItem value={PurposeType.BUSINESS_EXPANSION}>Business Expansion</MenuItem>
                <MenuItem value={PurposeType.WORKING_CAPITAL}>Working Capital</MenuItem>
                <MenuItem value={PurposeType.OTHER}>Other</MenuItem>
            </TextField>

            <TextField
                label="Purpose Description"
                fullWidth
                margin="normal"
                multiline
                rows={4}
                value={purposeDescription}
                onChange={e => setPurposeDescription(e.target.value)}
                placeholder="Describe the purpose"
            />

            <div style={{ marginTop: 24 }}>
                <Button
                    color="primary"
                    variant="contained"
                    onClick={submit}
                    disabled={loading}
                    style={{ marginRight: 12 }}
                >
                    Submit
                </Button>

                <Button
                    variant="outlined"
                    onClick={() => onMenuSelect('VIEW_APP')}
                    disabled={loading}
                >
                    Cancel
                </Button>
            </div>

        </Paper>
    )

}

export default CreateApplication


