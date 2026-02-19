# nrnm141661-version-upgrade-app

Credit Application Management System

Full lifecycle credit application platform with strict stage guardrails, audit tracking, centralized error handling, and enterprise-ready architecture.

## Tech Stack:-

| Layer       | Technology                      |
| ----------- | ------------------------------- |
| Frontend    | Next.js 6.1.1 + React 16        |
| UI          | Material UI 1.5.1               |
| Backend     | Express (Custom Next Server)    |
| Runtime     | Node 14                         |
| Database    | MongoDB                         |
| Validation  | Zod                             |
| API Docs    | Swagger                         |
| HTTP Client | Axios (with global interceptor) |

# System Architecture

Browser (React + MUI)
↓
Axios (Global Error Handling)
↓
Express Custom Server (Next.js)
↓
Application Routes
↓
MongoDB

# Application Lifecycle Flow

CREATE
↓
INFO
↓
KYC
↓
UNDERWRITING
↓
DECISION
↓
COMPLETED

# API Endpoints

| Method | Endpoint                                   |
| ------ | ------------------------------------------ |
| POST   | /api/application/create                    |
| GET    | /api/application/applications              |
| GET    | /api/application/:applicationNumber        |
| PUT    | /api/application/:id/info                  |
| PUT    | /api/application/:id/kyc/submit            |
| PUT    | /api/application/:id/kyc/complete          |
| PUT    | /api/application/:id/underwriting/start    |
| PUT    | /api/application/:id/underwriting/complete |
| POST   | /api/application/:id/decision/approve      |
| POST   | /api/application/:id/decision/reject       |
| GET    | /api/application/:id/audit                 |

# Swagger API Docs

Available at: http://localhost:8089/api-docs
Swagger configuration:/swagger.ts

# #Setup Instructions

Install Dependencies: npm install

# Start MongoDB

open command prompt use : mongod --dbpath C:\mongo\data

create database : legacy_app2

# Run Development Server

npm run dev

# Server runs at:

http://localhost:8089
