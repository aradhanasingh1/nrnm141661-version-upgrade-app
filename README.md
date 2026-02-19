# Application Lifecycle System

This project is a full-stack application system with audit tracking.

It includes:
- User authentication
- Application lifecycle stages
- Audit trail
- Swagger API documentation
- UI demo flow

---

## Tech Stack

Backend:
- Node.js
- Express
- TypeScript
- MongoDB
- JWT Authentication
- Swagger

Frontend:
- Next.js 14
- Material UI (MUI)

---

## Setup Instructions

### 1. Install dependencies

Backend:
cd server
npm install

Frontend:
cd client
npm install

---

### 2. Environment Variables

Create a `.env` file inside the `server` folder:

PORT=3000  
MONGO_URI=mongodb://localhost:27017/applicationDB  
JWT_SECRET=secretkey  

---

### 3. Run the project

Backend:
cd server
npm run dev

Frontend:
cd client
npm run dev

Backend runs at:
http://localhost:3000

Frontend runs at:
http://localhost:3001

Swagger available at:
http://localhost:3000/api-docs

---

## Application Lifecycle Flow

The application goes through the following stages:

1. Create Application
2. Info Stage
3. KYC Stage
4. Underwriting Stage
5. Decision Stage

Each stage update is recorded in the Audit Trail.

---

## Audit Trail

Audit stores:
- Action performed
- Old stage
- New stage
- Actor
- Timestamp

API:
GET /applications/:id/audit

---

## Demo Flow (UI)

Create → Fill Info → Complete KYC → Underwriting → Decision

Audit tab shows timeline of all changes.

---

## API Documentation

Swagger UI:
http://localhost:3000/api-docs

All backend APIs are available for testing in Swagger.

---

## Folder Structure

server/
  routes/
  middleware/
  models/
  swagger.ts
  index.ts

client/
  app/
  components/

---

## Status

Day 9 Task Completed:
- Audit timeline implemented
- Swagger added
- Full lifecycle demo ready
