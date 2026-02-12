import React, { useState } from 'react'
import axios from 'axios'
import ApplicationType from '../../server/types/ApplicationType'
import PurposeType from '../../server/types/PurposeType'
import CurrencyType from '../../server/types/CurrencyType'

import {
    Paper,
    Typography,
    TextField,
    Button,
    MenuItem
} from '@material-ui/core'

// 1. Define the Props interface to accept the navigation function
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
    );
    const [purpose, setPurpose] = useState<PurposeType>(PurposeType.HOME_RENOVATION);
    const [purposeDescription, setPurposeDescription] = useState('');
    const [currency, setCurrency] = useState<CurrencyType>(CurrencyType.INR);

    const submit = async () => {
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

            alert(
                `Application created successfully! Your application number is ${response.data.applicationNumber}`
            )

            // 2. REDIRECT TO VIEW PAGE AFTER SUCCESS
            onMenuSelect('VIEW_APP');

        } catch (err: any) {
            if (err.response && err.response.status === 400) {
                alert(`Validation error: ${err.response.data.message}`)
                return
            }

            if (err.response && err.response.status === 409) {
                alert(err.response.data.message)
                return
            }

            console.error('Create application failed', err)
            alert('Something went wrong. Please try again.')
        }
    }

    return (
        <Paper style={{ padding: 24, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Typography variant="title">
                    Create Application
                </Typography>
                {/* 3. Optional: Add a back button for better UX */}
                <Button onClick={() => onMenuSelect('VIEW_APP')}>Back to List</Button>
            </div>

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
                placeholder="Describe the purpose of the credit application"
            />

            <div style={{ marginTop: 24 }}>
                <Button
                    color="primary"
                    variant="contained"
                    onClick={submit}
                    style={{ marginRight: 12 }}
                >
                    Submit
                </Button>
                <Button
                    variant="outlined"
                    onClick={() => onMenuSelect('VIEW_APP')}
                >
                    Cancel
                </Button>
            </div>
        </Paper>
    )
}

export default CreateApplication