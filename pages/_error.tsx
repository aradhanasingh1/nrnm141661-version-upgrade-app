import React from "react"
import Router from "next/router"
import AppLayout from "../components/Layout/AppLayout"

import Paper from "@material-ui/core/Paper"
import Typography from "@material-ui/core/Typography"
import Button from "@material-ui/core/Button"
import Divider from "@material-ui/core/Divider"

type Props = {
  statusCode?: number
}

export default class ErrorPage extends React.Component<Props> {
  static getInitialProps({ res, err }: any) {
    const statusCode = res ? res.statusCode : err ? err.statusCode : 404
    return { statusCode }
  }

  getMeta(statusCode: number) {
    if (statusCode === 404) {
      return {
        code: "404",
        title: "Oops… this page vanished....😶‍🌫️",
        sub:
          "That route isn’t available. Don’t worry — the app’s doing great 😎",
        primaryText: "Go Dashboard",
        primaryAction: () => Router.push("/applications"),
        accent: "blue"
      }
    }

    if (statusCode === 401) {
      return {
        code: "401",
        title: "Hold up — you’re not logged in. 🧐",
        sub: "No login, no entry 😤 Your session might’ve expired. Log in again.",
        primaryText: "Go Login",
        primaryAction: () => Router.push("/"),
        accent: "amber"
      }
    }

    if (statusCode === 403) {
      return {
        code: "403",
        title: "NO Access boss 😈",
        sub: "Nice try. This page isn’t for you.",
        primaryText: "Go Dashboard",
        primaryAction: () => Router.push("/applications"),
        accent: "purple"
      }
    }

    return {
      code: "500",
      title: "The server is currently taking a nap 😵‍💫",
      sub: "Refresh and retry. If it keeps failing, the logs will tell the truth.",
      primaryText: "Refresh Page",
      primaryAction: () => window.location.reload(),
      accent: "red"
    }
  }

  render() {
    const statusCode = this.props.statusCode || 404
    const meta = this.getMeta(statusCode)

    return (
      <AppLayout title={`${meta.code} - Error`}>
        <div style={styles.root}>
          <div style={styles.bg} />
          <div style={styles.grid} />

          <div style={styles.blob1} />
          <div style={styles.blob2} />
          <div style={styles.blob3} />

          <div style={styles.particles}>
            <span style={{  top: "18%", left: "12%" }} />
            <span style={{  top: "28%", left: "82%" }} />
            <span style={{ top: "78%", left: "16%" }} />
            <span style={{  top: "70%", left: "74%" }} />
            <span style={{  top: "52%", left: "52%" }} />
          </div>

          <div style={styles.ringWrap}>
            <div style={styles.ring} />
            <Paper style={styles.card}>
              <div style={styles.headerRow}>
                <div style={styles.badge}>
                  <span style={styles.badgeDot} />
                  <span style={styles.badgeText}>SYSTEM STATUS</span>
                </div>

                <Typography style={styles.topRight}>
                  {new Date().toLocaleString()}
                </Typography>
              </div>

              <div style={styles.codeWrap}>
                <Typography style={styles.code}>{meta.code}</Typography>
                <Typography style={styles.codeShadow}>{meta.code}</Typography>
              </div>

              <Typography style={styles.title}>{meta.title}</Typography>

              <Typography style={styles.sub}>{meta.sub}</Typography>

              <Divider style={styles.divider} />

              <div style={styles.btnRow}>
                <Button
                  variant="contained"
                  color="primary"
                  style={styles.primaryBtn}
                  onClick={meta.primaryAction}
                >
                  {meta.primaryText}
                </Button>

                <Button
                  variant="outlined"
                  style={styles.outlineBtn}
                  onClick={() => Router.back()}
                >
                  Go Back
                </Button>

                <Button
                  variant="text"
                  style={styles.ghostBtn}
                  onClick={() => Router.push("/applications")}
                >
                  Home
                </Button>
              </div>

              <div style={styles.smallRow}>
                <Typography style={styles.tip}>
                  Status: {statusCode} • Next.js 6 custom error handler
                </Typography>
              </div>
            </Paper>
          </div>

          <style jsx global>{`
            @keyframes floaty {
              0% {
                transform: translateY(0px);
              }
              50% {
                transform: translateY(-14px);
              }
              100% {
                transform: translateY(0px);
              }
            }

            @keyframes bgmove {
              0% {
                transform: translateX(-6%) translateY(-4%);
              }
              50% {
                transform: translateX(6%) translateY(4%);
              }
              100% {
                transform: translateX(-6%) translateY(-4%);
              }
            }

            @keyframes ringSpin {
              0% {
                transform: rotate(0deg);
              }
              100% {
                transform: rotate(360deg);
              }
            }

            @keyframes shimmer {
              0% {
                opacity: 0.6;
                transform: translateX(-30%);
              }
              50% {
                opacity: 1;
                transform: translateX(30%);
              }
              100% {
                opacity: 0.6;
                transform: translateX(-30%);
              }
            }

            @keyframes glitch {
              0% {
                transform: translate(0px, 0px);
                opacity: 1;
              }
              12% {
                transform: translate(-2px, 1px);
                opacity: 0.9;
              }
              24% {
                transform: translate(2px, -1px);
                opacity: 0.9;
              }
              36% {
                transform: translate(-3px, 2px);
                opacity: 0.85;
              }
              48% {
                transform: translate(3px, -2px);
                opacity: 0.85;
              }
              60% {
                transform: translate(-2px, 1px);
                opacity: 0.9;
              }
              72% {
                transform: translate(2px, -1px);
                opacity: 0.9;
              }
              100% {
                transform: translate(0px, 0px);
                opacity: 1;
              }
            }

            @keyframes particle {
              0% {
                transform: translateY(0px);
                opacity: 0.35;
              }
              50% {
                transform: translateY(-18px);
                opacity: 0.9;
              }
              100% {
                transform: translateY(0px);
                opacity: 0.35;
              }
            }
          `}</style>
        </div>
      </AppLayout>
    )
  }
}

const styles: any = {
  root: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    position: "relative",
    overflow: "hidden"
  },

  bg: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle at 12% 12%, rgba(99,102,241,0.22), transparent 45%), radial-gradient(circle at 72% 18%, rgba(56,189,248,0.18), transparent 45%), radial-gradient(circle at 52% 88%, rgba(34,197,94,0.14), transparent 55%), radial-gradient(circle at 90% 88%, rgba(244,63,94,0.12), transparent 55%), linear-gradient(180deg, #ffffff 0%, #f6f7fb 100%)",
    animation: "bgmove 9s ease-in-out infinite"
  },

  grid: {
    position: "absolute",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(15,23,42,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.04) 1px, transparent 1px)",
    backgroundSize: "54px 54px",
    maskImage:
      "radial-gradient(circle at 50% 40%, rgba(0,0,0,1), rgba(0,0,0,0))",
    opacity: 0.85
  },

  blob1: {
    position: "absolute",
    width: 520,
    height: 520,
    borderRadius: 999,
    top: -220,
    right: -180,
    background: "radial-gradient(circle, rgba(37,99,235,0.30), transparent 65%)",
    filter: "blur(2px)",
    animation: "floaty 6s ease-in-out infinite"
  },

  blob2: {
    position: "absolute",
    width: 560,
    height: 560,
    borderRadius: 999,
    bottom: -240,
    left: -210,
    background: "radial-gradient(circle, rgba(168,85,247,0.22), transparent 65%)",
    filter: "blur(2px)",
    animation: "floaty 7s ease-in-out infinite"
  },

  blob3: {
    position: "absolute",
    width: 360,
    height: 360,
    borderRadius: 999,
    top: "38%",
    left: "62%",
    background: "radial-gradient(circle, rgba(34,197,94,0.12), transparent 65%)",
    filter: "blur(2px)",
    animation: "floaty 8s ease-in-out infinite"
  },

  particles: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    zIndex: 1
  },

  p: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 999,
    background: "rgba(15,23,42,0.14)",
    boxShadow: "0 0 0 6px rgba(99,102,241,0.05)",
    animation: "particle 4.8s ease-in-out infinite"
  },

  ringWrap: {
    position: "relative",
    width: 780,
    maxWidth: "100%",
    zIndex: 3
  },

  ring: {
    position: "absolute",
    inset: -2,
    borderRadius: 26,
    background:
      "conic-gradient(from 90deg, rgba(99,102,241,0.55), rgba(56,189,248,0.35), rgba(34,197,94,0.25), rgba(168,85,247,0.35), rgba(244,63,94,0.25), rgba(99,102,241,0.55))",
    filter: "blur(0px)",
    animation: "ringSpin 7s linear infinite",
    opacity: 0.95
  },

  card: {
    width: "100%",
    maxWidth: "100%",
    padding: 28,
    borderRadius: 24,
    position: "relative",
    zIndex: 2,
    border: "1px solid rgba(148,163,184,0.30)",
    background: "rgba(255,255,255,0.72)",
    backdropFilter: "blur(18px)",
    boxShadow: "0 34px 90px rgba(15,23,42,0.18)"
  },

  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12
  },

  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    borderRadius: 999,
    background: "rgba(15,23,42,0.06)",
    border: "1px solid rgba(15,23,42,0.10)"
  },

  badgeDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    background: "rgba(34,197,94,0.85)",
    boxShadow: "0 0 0 6px rgba(34,197,94,0.12)"
  },

  badgeText: {
    fontSize: 12,
    fontWeight: 1000,
    letterSpacing: 0.8,
    color: "#0f172a"
  },

  topRight: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: 800
  },

  codeWrap: {
    position: "relative",
    display: "inline-block"
  },

  code: {
    fontSize: 96,
    fontWeight: 1000,
    letterSpacing: -3,
    color: "#0f172a",
    lineHeight: 1,
    position: "relative",
    zIndex: 2,
    animation: "glitch 2.4s ease-in-out infinite"
  },

  codeShadow: {
    position: "absolute",
    top: 0,
    left: 0,
    fontSize: 96,
    fontWeight: 1000,
    letterSpacing: -3,
    lineHeight: 1,
    color: "rgba(99,102,241,0.28)",
    zIndex: 1,
    transform: "translate(6px, 4px)"
  },

  title: {
    marginTop: 12,
    fontWeight: 1000,
    fontSize: 22,
    color: "#0f172a"
  },

  sub: {
    marginTop: 10,
    color: "#475569",
    fontWeight: 800,
    fontSize: 14,
    lineHeight: 1.65,
    maxWidth: 640
  },

  divider: {
    marginTop: 18,
    marginBottom: 18,
    opacity: 0.7
  },

  btnRow: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    alignItems: "center"
  },

  primaryBtn: {
    borderRadius: 16,
    fontWeight: 1000,
    textTransform: "none",
    paddingLeft: 18,
    paddingRight: 18,
    paddingTop: 10,
    paddingBottom: 10,
    boxShadow: "0 18px 40px rgba(37,99,235,0.25)"
  },

  outlineBtn: {
    borderRadius: 16,
    fontWeight: 1000,
    textTransform: "none",
    paddingLeft: 18,
    paddingRight: 18,
    paddingTop: 10,
    paddingBottom: 10,
    border: "1px solid rgba(15,23,42,0.18)"
  },

  ghostBtn: {
    borderRadius: 16,
    fontWeight: 1000,
    textTransform: "none",
    paddingLeft: 10,
    paddingRight: 10,
    color: "#334155"
  },

  smallRow: { marginTop: 18 },

  tip: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: 800
  }
}
