import React from "react"
import Paper from "@material-ui/core/Paper"
import Typography from '@material-ui/core/Typography'
import { Button } from "@material-ui/core"

interface Props {
    onMenuSelect: (view: string) => void
}
const ServerErrorFallback: React.FC<Props> = ({ onMenuSelect }) => {
    return (

        <Paper style={{ padding: 40, textAlign: "center" }}>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 20
                }}
            >
                <Button
                    variant="outlined"
                    onClick={() => onMenuSelect('VIEW_APP')}
                >
                    Back
                </Button>
            </div>

            <Typography variant="headline" gutterBottom>
                Something went wrong
            </Typography>

            <Typography style={{ marginTop: 16 }}>
                Our system is currently unavailable. Please try again later.
            </Typography>
        </Paper>
    )
}

export default ServerErrorFallback
