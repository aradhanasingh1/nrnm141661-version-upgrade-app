import React, { useEffect, useState } from "react";
import axios from "axios";
import {
    Paper,
    Typography,
    List,
    ListItem,
    ListItemText,
    Divider,
    CircularProgress,
    Button,
    Avatar
} from "@material-ui/core";

import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import CancelIcon from '@material-ui/icons/Cancel';
import AssignmentIcon from '@material-ui/icons/Assignment';
import VerifiedUserIcon from '@material-ui/icons/VerifiedUser';
import GavelIcon from '@material-ui/icons/Gavel';
import InfoIcon from '@material-ui/icons/Info';


interface Props {
    applicationNumber: string;
    onMenuSelect: (view: string) => void
}

const AuditTrail: React.FC<Props> = ({ applicationNumber, onMenuSelect }) => {

    const [auditData, setAuditData] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchAudit = async () => {
        try {
            setLoading(true);
            setError(null);

            const res = await axios.get(
                `/api/application/${applicationNumber}/audit`
            );

            if (!res.data.success) {
                setError(res.data.error?.message || "Failed to load audit");
                return;
            }

            setAuditData(res.data.data);

        } catch (err: any) {

            const status = err.response?.status
            const apiError = err.response?.data?.error

            if (status === 404 || apiError?.code === "NOT_FOUND") {
                setError("Application not found")
                return
            }

            if (status === 503 || apiError?.code === "DB_UNAVAILABLE") {
                setError("System temporarily unavailable. Please try again later.")
                return
            }

            if (status === 500 || apiError?.code === "SERVER_ERROR") {
                onMenuSelect("SERVER_FALLBACK")
                return
            }

            // Network error (server down completely)
            if (!err.response) {
                setError("Unable to connect to server.")
                return
            }

            // Fallback
            setError(apiError?.message || "Unexpected error occurred")
        }
        finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (applicationNumber) {
            fetchAudit();
        }
    }, [applicationNumber]);


    const getAuditIcon = (action: string) => {
        switch (action) {

            case "APPLICATION_CREATED":
                return (
                    <Avatar style={{ background: "#3f51b5", marginRight: 12 }}>
                        <AssignmentIcon />
                    </Avatar>
                );

            case "INFO_SUBMITTED":
                return (
                    <Avatar style={{ background: "#2196f3", marginRight: 12 }}>
                        <InfoIcon />
                    </Avatar>
                );

            case "KYC_SUBMITTED":
                return (
                    <Avatar style={{ background: "#ff9800", marginRight: 12 }}>
                        <VerifiedUserIcon />
                    </Avatar>
                );

            case "KYC_VERIFIED":
                return (
                    <Avatar style={{ background: "green", marginRight: 12 }}>
                        <CheckCircleIcon />
                    </Avatar>
                );

            case "KYC_REJECTED":
                return (
                    <Avatar style={{ background: "red", marginRight: 12 }}>
                        <CancelIcon />
                    </Avatar>
                );

            case "UNDERWRITING_SUBMITTED":
                return (
                    <Avatar style={{ background: "#9c27b0", marginRight: 12 }}>
                        <GavelIcon />
                    </Avatar>
                );

            case "UNDERWRITING_APPROVED":
                return (
                    <Avatar style={{ background: "green", marginRight: 12 }}>
                        <CheckCircleIcon />
                    </Avatar>
                );

            case "UNDERWRITING_REJECTED":
                return (
                    <Avatar style={{ background: "red", marginRight: 12 }}>
                        <CancelIcon />
                    </Avatar>
                );

            case "APPLICATION_APPROVED":
                return (
                    <Avatar style={{ background: "green", marginRight: 12 }}>
                        <CheckCircleIcon />
                    </Avatar>
                );

            case "APPLICATION_REJECTED":
                return (
                    <Avatar style={{ background: "red", marginRight: 12 }}>
                        <CancelIcon />
                    </Avatar>
                );

            default:
                return (
                    <Avatar style={{ background: "#9e9e9e", marginRight: 12 }}>
                        <AssignmentIcon />
                    </Avatar>
                );
        }
    };



    return (<>
        <Button
            variant="outlined"
            onClick={() => onMenuSelect('APP_DETAIL')}
        >
            Back
        </Button>
        <Paper style={{ marginTop: 24, padding: 24 }}>



            <Typography variant="headline" gutterBottom>
                Audit Timeline
            </Typography>

            {loading && (
                <div style={{ textAlign: "center", marginTop: 20 }}>
                    <CircularProgress size={24} />
                    <Typography style={{ marginTop: 10 }}>
                        Loading audit...
                    </Typography>
                </div>
            )}

            {error && (
                <Typography color="error" style={{ marginTop: 16 }}>
                    {error}
                </Typography>
            )}

            {!loading && !error && auditData.length === 0 && (
                <Typography style={{ marginTop: 16 }}>
                    No audit records found.
                </Typography>
            )}

            {!loading && !error && auditData.length > 0 && (
                <List>

                    {auditData.map((entry, index) => (
                        <div key={index}>

                            <ListItem alignItems="flex-start">
                                {getAuditIcon(entry.action)}

                                <ListItemText
                                    style={{ marginLeft: 12 }}
                                    primary={entry.action}
                                    secondary={
                                        entry.oldStage
                                            ? entry.oldStage + " → " + entry.newStage
                                            : "START → " + entry.newStage
                                    }
                                />
                            </ListItem>

                            <Typography
                                variant="caption"
                                style={{
                                    marginLeft: 16,
                                    color: "#666"
                                }}
                            >
                                {entry.actor} |{" "}
                                {new Date(entry.timestamp).toLocaleString()}
                            </Typography>

                            {index < auditData.length - 1 && (
                                <Divider style={{ margin: "12px 0" }} />
                            )}

                        </div>
                    ))}

                </List>
            )}

        </Paper>
    </>
    );
};

export default AuditTrail;
