import React, { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Stepper,
  Step,
  StepLabel
} from '@material-ui/core'

const steps = ['Info', 'KYC', 'UNDERWRITING', 'DECISION']

const stageToStepIndex = (stage: string) => {
  switch (stage) {
    case 'INFO':
      return 0
    case 'KYC':
      return 1
    case 'UNDERWRITING':
      return 2
    case 'DECISION':
      return 3
    default:
      return 0
  }
}

interface Props {
  applicationNumber: string
}

const ApplicationDetail: React.FC<Props> = ({ applicationNumber }) => {
  const [application, setApplication] = useState<any>(null)

  useEffect(() => {
    axios
      .get(`/api/application/${applicationNumber}`)
      .then(res => setApplication(res.data))
  }, [applicationNumber])

  if (!application) return null

  const activeStep = stageToStepIndex(application.currentStage)
  console.log('Application step:', activeStep)

  return (
    <>
      <Card style={{ marginTop: 24 }}>
        <CardContent>
          <Typography variant="title">
            Application {application.applicationNumber}
          </Typography>

          <Typography>
            {application.applicantName} – {application.applicantEmail}
          </Typography>

          <Typography>
            Amount: {application.amount} {application.currency}
          </Typography>

          <div style={{ marginTop: 12 }}>
            <Chip
              label={`Stage: ${application.currentStage}`}
              color="primary"
              style={{ marginRight: 8 }}
            />
            <Chip
              label={`Status: ${application.currentStatus}`}
              color="secondary"
            />
          </div>
        </CardContent>
      </Card>

      <Stepper activeStep={activeStep} style={{ marginTop: 24 }}>
        {steps.map(step => (
          <Step key={step}>
            <StepLabel>{step}</StepLabel>
          </Step>
        ))}
      </Stepper>
    </>
  )
}

export default ApplicationDetail