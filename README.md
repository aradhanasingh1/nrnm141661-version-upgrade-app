# nrnm141661-version-upgrade-app

# Role-Based Access Controlled Dashboard

A production-oriented dashboard application built using **Next.js (v6)**, **TypeScript**, and **Material-UI**.  
This project demonstrates structured authentication handling, role-based authorization, and centralized error management using a scalable architectural approach.

---

## 📌 Overview

This application implements:

- Token-based authentication
- Role-based route authorization
- Centralized error handling (401, 403, 404, 500)
- Custom animated error UI
- Higher-Order Component (HOC) based access control
- API-driven role validation

The architecture is designed to separate concerns between authentication, authorization, and presentation logic.

---

## 🧱 Tech Stack

- **Next.js 6**
- **React**
- **TypeScript**
- **Material-UI**
- Node.js
- Express (API layer)
- JSON Web Tokens (JWT)

---

---

## 🔐 Authentication Flow

1. User logs in.
2. Authentication token is stored in `localStorage`.
3. Protected pages are wrapped using a custom `withRole` Higher-Order Component.
4. The HOC:
   - Validates token presence
   - Calls `/api/profile`
   - Verifies user role
   - Redirects based on validation result

---

## 🛡 Role-Based Authorization

Protected pages are wrapped as follows:

```ts
export default withRole(ApplicationsPage, ["ADMIN", "USER"])

## Redirect Logic


Scenario
Response
Token missing
401 – Unauthorized
Invalid token
401 – Unauthorized
Role not permitted
403 – Forbidden
API failure
500 – Internal Server Error
Route not found
404 – Not Found
All errors are handled centrally through _error.tsx.

## Getting Started


Install Dependencies
Bash
Copy code
npm install
Run Development Server
Bash
Copy code
npm run dev
Application will run at:
Copy code

http://localhost:3000