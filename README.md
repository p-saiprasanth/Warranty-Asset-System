# Warranty Asset System

A full-stack academic project for recording purchased assets, tracking warranty expiry and recording maintenance activity. This repository is a fork of the upstream Warranty-Asset-System project; see the commit history and original repository for provenance and contribution attribution.

## Implemented components

- React interface for registration, login and an asset dashboard.
- Express API for registration, authentication and product records.
- MongoDB/Mongoose models for users, products and maintenance.
- Warranty expiry calculation from purchase date and warranty period.
- Product creation, user-specific listing and deletion; optional invoice upload and maintenance record submission.
- Password hashing with bcrypt and token-based authentication in the backend implementation.

## Structure

| File or directory | Purpose |
| --- | --- |
| `App.js`, `Login.js`, `Register.js`, `Dashboard.js` | React views |
| `server.js` | Express server and database connection |
| `routes/`, `controllers/` | API routes and business logic |
| `models/` | Mongoose data models |
| `middleware/` | Authentication middleware |

## Local development status

The repository contains frontend and backend source, but the root package manifest contains primarily frontend dependencies and the conventional Create React App directory layout is not present. Complete the frontend/backend dependency and source layout before treating this as a reproducibly runnable application. The backend expects a separately configured MongoDB database and securely supplied environment variables.

The frontend's declared commands are `npm start`, `npm run build` and `npm test`. These are not evidence that the current checkout builds successfully.

## Security and limitations

This is a demonstration project, not production-ready. Use synthetic records and test files only. Validate input, enforce resource ownership, protect file uploads and credentials, restrict production origins, and complete reproducible setup and testing before deployment. Do not upload real invoices, personal documents or secret configuration to source control.
